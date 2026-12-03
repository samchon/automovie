import {
  AutoMovieNodeKind,
  IAutoMovieAimDriver,
  IAutoMovieChannel,
  IAutoMovieChannelLimit,
  IAutoMovieColor,
  IAutoMovieCopyDriver,
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieDrivenDriver,
  IAutoMovieDriver,
  IAutoMovieIKDriver,
  IAutoMovieLight,
  IAutoMovieLightShadow,
  IAutoMovieModel,
  IAutoMovieNode,
  IAutoMovieParentDriver,
  IAutoMoviePropArticulation,
  IAutoMoviePropSpec,
  IAutoMovieQuaternion,
  IAutoMovieScene,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type AutoMovieLightProperty,
  type IAutoMovieBoundProfile,
  type IAutoMovieClampOutcome,
  type IAutoMovieClampViolation,
  type IAutoMovieClip,
  type IAutoMovieLightChannelProperty,
  type IAutoMovieLightOverride,
  type IAutoMovieLightPointer,
  type IAutoMovieLowerSkeletonNodes,
  type IAutoMovieProfile,
  type IAutoMovieProfileApplication,
  type IAutoMovieResolveInput,
  type IAutoMovieResolveOutput,
  type IAutoMovieResolveViolation,
  type IAutoMovieSampledChannel,
  type IAutoMovieSceneToNodes,
  type IAutoMovieShotLightingInput,
  type IAutoMovieValueDriver,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineLightChannelProperties } from "./AutoMovieEngineLightChannelProperties";
import { AutoMovieEngineMotionRootNodeId } from "./AutoMovieEngineMotionRootNodeId";
import { AutoMovieEngineSequence } from "./AutoMovieEngineSequence";
import { admitChannel } from "./internal/admitChannel";
import { lerpChannelValues } from "./internal/lerpChannelValues";
import { prepareSlerpChannelValues } from "./internal/prepareSlerpChannelValues";

/** Public operations for Auto Movie Engine Resolve. */
export namespace AutoMovieEngineResolve {
  /**
   * Apply CCD or FABRIK to a world-space chain and update the caller's
   * matrices.
   *
   * Provide at least two admitted chain nodes with positive link lengths. An
   * omitted iteration budget uses 10, and a residual within 1e-6 metres can
   * stop the solve early. Position and shortest-arc rotation updates use the
   * requested influence. The tip subtree is recomposed afterward.
   *
   * The solve uses geometric reach and authored chain order. Callers apply any
   * pole constraints or anatomical limits separately. A failure can follow
   * earlier writes.
   */
  export function applyIterativeIK(
    d: IAutoMovieIKDriver,
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
    childrenById: Map<string, string[]>,
  ): void {
    validateInfluence("iterative IK", d.influence);
    const iterations: number = readIterations(d.iterations);
    if (d.chain.length < 2)
      throw new Error(
        `world driver iterative IK chain needs at least 2 nodes, but had ${d.chain.length}`,
      );

    const matrices: number[][] = d.chain.map((id: string): number[] =>
      readWorld(world, id, "iterative IK chain"),
    );
    const before: IAutoMovieVector3[] = matrices.map(
      (m: number[]): IAutoMovieVector3 => AutoMovieEngineMatrix4.position(m),
    );
    const lengths: number[] = [];
    for (let i: number = 0; i + 1 < before.length; ++i) {
      const length: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(before[i + 1]!, before[i]!),
      );
      if (length <= 0)
        throw new Error(
          `world driver iterative IK segment ${i} length must be > 0, but was ${length}`,
        );
      lengths.push(length);
    }
    const goal: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(
      readWorld(world, d.goal, "iterative IK goal"),
    );

    const after: IAutoMovieVector3[] =
      d.solver === "ccd"
        ? solveCcd(before, goal, iterations)
        : solveFabrik(before, lengths, goal, iterations);

    writeChain(d, world, matrices, before, after, childrenById, localById);
  }

  /**
   * Compose a fresh map of node world matrices from parent-local transforms.
   *
   * An optional local override replaces the corresponding rest transform. Nodes
   * can be supplied in any order. Duplicate identifiers, missing parents and
   * parent cycles throw. Matrix composition preserves shear from nested scales
   * and rotations.
   */
  export function composeScene(
    nodes: IAutoMovieNode[],
    localOverrides?: Map<string, IAutoMovieTransform>,
  ): Map<string, number[]> {
    const compose = prepareSceneComposition(nodes);
    return compose(nodes.map((node) => localOverrides?.get(node.id)));
  }

  /**
   * Create rest-pose nodes for an admitted skeleton, under one synthetic
   * identity group.
   *
   * The optional prefix qualifies root, bone and parent identifiers. The group
   * can be parented at the supplied placement. Bone rest translation and
   * rotation are borrowed, and each output transform gets a fresh scale.
   */
  export function lowerSkeletonNodes(
    props: IAutoMovieLowerSkeletonNodes.IProps,
  ): IAutoMovieNode[] {
    const prefix: string = props.prefix ?? "";
    const rootId: string = `${prefix}${AutoMovieEngineMotionRootNodeId}`;
    const nodes: IAutoMovieNode[] = [
      {
        id: rootId,
        name: null,
        parent: props.rootParent ?? null,
        kind: "group",
        transform: AutoMovieEngineTransform.identity(),
        mesh: null,
        camera: null,
        light: null,
        skin: null,
      },
    ];
    for (const bone of props.skeleton.bones)
      nodes.push({
        id: `${prefix}${bone.bone}`,
        name: null,
        parent: bone.parent === null ? rootId : `${prefix}${bone.parent}`,
        kind: "bone",
        transform: AutoMovieEngineTransform.of(bone.rest.translation, bone.rest.rotation),
        mesh: null,
        camera: null,
        light: null,
        skin: null,
      });
    return nodes;
  }

  /**
   * Apply copy and driven descriptors to the sampled channel map in dependency
   * order.
   *
   * The function updates the supplied samples in place. Other descriptors are
   * returned in their original order for later passes. Dependency cycles throw.
   * A driven descriptor with no curve uses its linear input and output ranges.
   */
  export function resolveDrivers(
    drivers: IAutoMovieDriver[],
    sampled: Map<string, IAutoMovieSampledChannel>,
    nodesById: Map<string, IAutoMovieNode>,
  ): IAutoMovieDriver[] {
    const value: ValueDriver[] = [];
    const deferred: IAutoMovieDriver[] = [];
    for (const d of drivers)
      if (d.type === "copy" || d.type === "driven") value.push(d);
      else deferred.push(d);

    for (const d of orderValueDrivers(value))
      if (d.type === "copy") applyCopy(d, sampled, nodesById);
      else applyDriven(d, sampled);

    return deferred;
  }

  /**
   * Resolve a scene frame from its staged nodes, clips, profiles, limits and
   * drivers.
   *
   * Sample track values, bind profile references, evaluate value drivers and
   * apply channel limits before composing world matrices. Profile limits and
   * drivers precede direct inputs. World drivers then update matrices. A later
   * failure can follow earlier matrix writes.
   */
  export function resolveFrame(input: IAutoMovieResolveInput): IAutoMovieResolveOutput {
    return prepareResolveFrame(input)(input.seconds);
  }

  /** Prepare the scene graph, their clip channels and resolution policy. */
  export function prepareResolveFrame(
    input: Omit<IAutoMovieResolveInput, "seconds">,
  ): (t: number) => IAutoMovieResolveOutput {
    const nodesById = new Map(
      input.nodes.map((node) => [node.id, node] as const),
    );
    const children = childrenIndex(input.nodes);
    const readClip = deferPreparation(() =>
      input.clip === null
        ? null
        : Array.isArray(input.clip)
          ? AutoMovieEngineSequence.prepareSampleClipSequence(input.clip)
          : AutoMovieEngineSequence.prepareSampleClip(
              input.clip as IAutoMovieClip,
            ),
    );

    // Profiles precede direct inputs. Prepare the policy independently so a
    // preparation failure is raised at the same read stage as its old call.
    const readPolicy = deferPreparation(() => {
      const limits: ILimitEntry[] = [];
      const drivers: IAutoMovieDriver[] = [];
      for (const application of input.profiles ?? []) {
        const bound = bindProfile(application);
        for (const limit of bound.limits) limits.push({ limit, profile: application.profile.id });
        drivers.push(...bound.drivers);
      }
      for (const limit of input.limits) limits.push({ limit, profile: null });
      drivers.push(...(input.drivers ?? []));
      const channel: ValueDriver[] = [];
      const world: IAutoMovieDriver[] = [];
      for (const driver of drivers)
        if (driver.type === "copy" || driver.type === "driven") channel.push(driver);
        else world.push(driver);
      return {
        limits: limits.map((entry) => ({
          ...entry,
          key: deferPreparation(() => channelKey(entry.limit.channel)),
        })),
        channel: orderValueDrivers(channel).map((driver) =>
          driver.type === "copy"
            ? prepareApplyCopy(driver, nodesById)
            : prepareApplyDriven(driver),
        ),
        world,
        driveWorld: prepareResolveWorldDrivers(world, children),
      };
    });
    const readComposition = deferPreparation(() =>
      prepareSceneComposition(input.nodes),
    );
    const entries = input.nodes.map((node) => ({
      node,
      translation: `node:${node.id}:translation`,
      rotation: `node:${node.id}:rotation`,
      scale: `node:${node.id}:scale`,
      weights: `node:${node.id}:weights`,
    }));

    return (t): IAutoMovieResolveOutput => {
      const sampled = new Map<string, IAutoMovieSampledChannel>();
      const source = readClip();
      if (source !== null) {
        const values = source.sample(t);
        for (const [place, key] of source.keys.entries()) {
          const channel = values[place];
          if (channel !== undefined) sampled.set(key, channel);
        }
      }

      const policy = readPolicy();
      for (const drive of policy.channel) drive(sampled);
      validateSampledNodeChannels(sampled, nodesById);

      const violations: IAutoMovieResolveViolation[] = [];
      for (const entry of policy.limits) {
        const key = entry.key();
        const hit = sampled.get(key);
        if (hit === undefined) continue;
        const outcome = applyKeyedChannelLimit(hit.value, entry.limit, key);
        hit.value = outcome.value;
        for (const v of outcome.violations)
          violations.push(
            entry.profile === null
              ? { ...v, channel: key }
              : { ...v, channel: key, profile: entry.profile },
          );
      }

      const weights = new Map<string, number[]>();
      const local = entries.map(
        ({ node, translation, rotation, scale, weights: key }) => {
          const t = sampled.get(translation);
          const r = sampled.get(rotation);
          const s = sampled.get(scale);
          const w = sampled.get(key);
          if (w !== undefined) weights.set(node.id, w.value);
          return t === undefined && r === undefined && s === undefined
            ? undefined
            : {
                translation: t ? toVec3(t.value) : node.transform.translation,
                rotation: r ? toQuat(r.value) : node.transform.rotation,
                scale: s ? toVec3(s.value) : node.transform.scale,
              };
        },
      );
      const world = readComposition()(local);
      if (policy.world.length === 0)
        return { world, weights, violations, deferredDrivers: [] };

      const localById = new Map(
        entries.map(
          ({ node }, at) => [node.id, local[at] ?? node.transform] as const,
        ),
      );
      const deferredDrivers = policy.driveWorld(world, localById);
      return { world, weights, violations, deferredDrivers };
    };
  }

  /**
   * Apply sampled shot-light channels to staged lights in staging order.
   *
   * Each track must name a canonical pointer to an existing light and an
   * animatable property carried by its light kind. Untouched lights are
   * returned by reference. Reconstructed lights retain unanimated fields. Admit
   * shots before resolving their producer uniqueness.
   */
  export function resolveShotLighting(
    input: IAutoMovieShotLightingInput,
  ): IAutoMovieLight[] {
    const staged: Map<string, IAutoMovieLight> = new Map(
      input.lights.map((light: IAutoMovieLight): [string, IAutoMovieLight] => [
        light.id,
        light,
      ]),
    );
    const overrides: Map<string, IAutoMovieLightOverride> = new Map<
      string,
      IAutoMovieLightOverride
    >();

    for (const clip of input.clips)
      for (const { channel, value } of AutoMovieEngineSequence.prepareSampleClip(
        clip,
      ).sample(input.seconds)) {
        const target: IAutoMovieLightPointer | null =
          channel.kind === "pointer"
            ? parseLightPointer(channel.pointer)
            : null;
        if (target === null)
          throw new Error(
            `light clip "${clip.id}" track must address /lights/<id>/<property>`,
          );
        const light: IAutoMovieLight | undefined = staged.get(target.light);
        if (light === undefined)
          throw new Error(
            `light clip "${clip.id}" addresses missing light "${target.light}"`,
          );
        const property: IAutoMovieLightChannelProperty =
          AutoMovieEngineLightChannelProperties[target.property];
        if (!property.carries(light.type))
          throw new Error(
            `light clip "${clip.id}" addresses "${target.property}", which ${AutoMovieEngineText.withArticle(light.type)} light does not carry`,
          );
        const carried: IAutoMovieLightOverride | undefined = overrides.get(
          target.light,
        );
        const override: IAutoMovieLightOverride = carried ?? {};
        if (carried === undefined) overrides.set(target.light, override);
        property.write(override, value);
      }

    return input.lights.map((light: IAutoMovieLight): IAutoMovieLight => {
      const override: IAutoMovieLightOverride | undefined = overrides.get(
        light.id,
      );
      return override === undefined
        ? light
        : applyLightOverride(light, override);
    });
  }

  /**
   * Apply aim, parent and supported analytic or iterative IK descriptors to
   * world matrices.
   *
   * Producer order determines which updates later drivers read. Changed
   * descendants are recomposed in the supplied child index. Unsupported
   * descriptors remain deferred. Aim and IK expect admitted nondegenerate
   * geometry and use solver tolerances.
   */
  export function resolveWorldDrivers(
    drivers: IAutoMovieDriver[],
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
    childrenById: Map<string, string[]>,
  ): IAutoMovieDriver[] {
    return prepareResolveWorldDrivers(drivers, childrenById)(world, localById);
  }

  /**
   * Lower staged placements, cameras, lights and registered articulation
   * subtrees to resolver nodes.
   *
   * Placements retain their rest transform. A registered model and prop
   * specification cannot both supply the same placement. Missing entries throw
   * when registries are supplied, unless partial models are enabled. Without
   * registries, placements are emitted without model subtrees.
   *
   * The composition pass separately checks the resulting parent graph.
   */
  export function sceneToNodes(
    props: IAutoMovieSceneToNodes.IProps,
  ): IAutoMovieNode[] {
    const {
      scene,
      models,
      props: propSpecs,
      allowPartialModels = false,
    }: {
      scene: IAutoMovieScene;
      models?: Record<string, IAutoMovieModel>;
      props?: Record<string, IAutoMoviePropSpec>;
      allowPartialModels?: boolean;
    } = props;
    const nodes: IAutoMovieNode[] = [];

    for (const placement of scene.nodes) {
      nodes.push({
        id: placement.id,
        name: null,
        parent: null,
        kind: "group",
        transform: placement.transform,
        mesh: null,
        camera: null,
        light: null,
        skin: null,
      });
      if (models === undefined && propSpecs === undefined) continue;
      const spec: IAutoMoviePropSpec | undefined = propSpecs?.[placement.model];
      const model: IAutoMovieModel | undefined = models?.[placement.model];
      if (spec !== undefined && model !== undefined)
        throw new Error(
          `sceneToNodes scene "${scene.id}" resolves model "${placement.model}" at node "${placement.id}" in BOTH the props and models registries: the registries contradict (a forged prop carries its own model)`,
        );
      if (spec !== undefined) {
        if (spec.articulation !== null)
          nodes.push(
            ...lowerArticulationNodes(
              spec.articulation,
              placementNodePrefix(placement.id),
              placement.id,
            ),
          );
        continue;
      }
      if (model === undefined && allowPartialModels) continue;
      if (model === undefined)
        throw new Error(
          `sceneToNodes scene "${scene.id}" places model "${placement.model}" at node "${placement.id}" but the registry has no such model`,
        );
      if (model.skeleton === null) continue;
      nodes.push(
        ...lowerSkeletonNodes({
          skeleton: model.skeleton,
          prefix: placementNodePrefix(placement.id),
          rootParent: placement.id,
        }),
      );
    }

    for (const camera of scene.cameras)
      nodes.push({
        id: camera.id,
        name: null,
        parent: null,
        kind: "camera",
        transform: camera.transform,
        mesh: null,
        camera: camera.id,
        light: null,
        skin: null,
      });

    for (const light of scene.lights)
      nodes.push({
        id: light.id,
        name: null,
        parent: null,
        kind: "light",
        transform: light.transform,
        mesh: null,
        camera: null,
        light: light.id,
        skin: null,
      });

    return nodes;
  }

  /**
   * Clamp a sampled channel component by component and report each violated
   * bound.
   *
   * A null bound or omitted trailing bound leaves its side free. A missing
   * slot, a bound beyond the value width, or a minimum above its maximum
   * throws. The result is a fresh values array with violations in component
   * order.
   */
  export function applyChannelLimit(
    value: number[],
    limit: IAutoMovieChannelLimit,
  ): IAutoMovieClampOutcome {
    return applyKeyedChannelLimit(value, limit, channelKey(limit.channel));
  }

  /**
   * Construct a light record of the staged kind with the supplied overrides.
   *
   * Apply only the fields that kind carries. Preserve unanimated nested fields
   * and any staged shadow policy. The returned light is a new wrapper.
   */
  export function applyLightOverride(
    light: IAutoMovieLight,
    override: IAutoMovieLightOverride,
  ): IAutoMovieLight {
    const base: IApplyLightOverrideBase = {
      id: light.id,
      transform: applyLightTransformOverride(light.transform, override),
      color: override.color ?? light.color,
      intensity: override.intensity ?? light.intensity,
      // Shadow casting is a staged renderer policy with no channel, so it is
      // carried rather than rebuilt. Spreading only the animated fields would let
      // dimming a lamp silently stop it casting, and each optional key is kept
      // ABSENT when the staged light omitted it so a folded light and an
      // untouched one serialize to the same bytes.
      ...(light.castShadow === undefined ? {} : { castShadow: light.castShadow }),
      ...(light.shadow === undefined ? {} : { shadow: light.shadow }),
    };
    switch (light.type) {
      case "directional":
        return { ...base, type: "directional" };
      case "point":
        return { ...base, type: "point", range: override.range ?? light.range };
      case "spot":
        return {
          ...base,
          type: "spot",
          range: override.range ?? light.range,
          coneAngle: override.coneAngle ?? light.coneAngle,
        };
      case "area":
        // A panel's extent is staged geometry, not a timeline axis: `width` and
        // `height` carry no channel entry, so no override can reach them and both
        // are carried through from the staged light.
        return {
          ...base,
          type: "area",
          width: light.width,
          height: light.height,
        };
    }
  }

  /**
   * Bind profile limits and drivers to concrete scene node IDs.
   *
   * A binding must name the applied profile and map each semantic node through
   * its own boneMap entries. An optional prefix qualifies mapped IDs. Pointer
   * channels retain their global addresses, and unchanged bound and curve data
   * are borrowed.
   */
  export function bindProfile(
    application: IAutoMovieProfileApplication,
  ): IAutoMovieBoundProfile {
    const { profile, binding }: IAutoMovieProfileApplication = application;
    const prefix: string = application.nodePrefix ?? "";
    if (binding.profile !== profile.id)
      throw new Error(
        `binding targets profile "${binding.profile}" but was applied to "${profile.id}"`,
      );

    function mapNode(key: string): string {
      const mapped: string | undefined = Object.hasOwn(binding.boneMap, key)
        ? binding.boneMap[key]
        : undefined;
      if (mapped === undefined)
        throw new Error(
          `profile "${profile.id}" binding has no boneMap entry for "${key}"`,
        );
      return `${prefix}${mapped}`;
    }

    function mapChannel(channel: IAutoMovieChannel): IAutoMovieChannel {
      return channel.kind === "node"
        ? { ...channel, node: mapNode(channel.node) }
        : channel;
    }

    const limits: IAutoMovieChannelLimit[] = profile.limits.map(
      (limit: IAutoMovieChannelLimit): IAutoMovieChannelLimit => ({
        ...limit,
        channel: mapChannel(limit.channel),
      }),
    );
    const drivers: IAutoMovieDriver[] = profile.drivers.map(
      (driver: IAutoMovieDriver): IAutoMovieDriver =>
        mapDriver(driver, mapNode, mapChannel),
    );
    return { limits, drivers };
  }

  /**
   * Linearly blend two vectors by the supplied influence.
   *
   * Each coordinate ordinarily adds the first value to the scaled endpoint
   * difference. For progress from zero through one, a difference that overflows
   * between finite endpoints uses their weighted sum instead.
   */
  export function blendVec(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 {
    const difference: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
    const result: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      a,
      AutoMovieEngineVector3.scale(difference, t),
    );
    if (t < 0 || t > 1) return result;
    return {
      x: recoverBlend(a.x, b.x, difference.x, result.x, t),
      y: recoverBlend(a.y, b.y, difference.y, result.y, t),
      z: recoverBlend(a.z, b.z, difference.z, result.z, t),
    };
  }

  /**
   * Decide whether an admitted channel carries quaternion rotation values.
   *
   * A node rotation path or a pointer channel typed as quaternion is
   * rotational. Invalid channel descriptions throw.
   */
  export function channelIsRotation(channel: IAutoMovieChannel): boolean {
    admitChannel(channel);
    return channel.kind === "node"
      ? channel.path === "rotation"
      : channel.valueType === "quaternion";
  }

  /**
   * Build a canonical sample-map key for an admitted channel.
   *
   * Node targets use the node identifier and transform path. Pointer targets
   * use their pointer text. The two kinds have distinct prefixes.
   */
  export function channelKey(channel: IAutoMovieChannel): string {
    admitChannel(channel);
    return channel.kind === "node"
      ? `node:${channel.node}:${channel.path}`
      : `ptr:${channel.pointer}`;
  }

  /**
   * Build a parent-to-children index from the supplied nodes.
   *
   * Roots contribute no parent entry. Child IDs are appended in input order.
   * Use graph admission separately for duplicate IDs, missing parents and
   * cycles.
   */
  export function childrenIndex(
    nodes: IAutoMovieNode[],
  ): Map<string, string[]> {
    const map: Map<string, string[]> = new Map<string, string[]>();
    for (const n of nodes)
      if (n.parent !== null) {
        const siblings: string[] | undefined = map.get(n.parent);
        if (siblings !== undefined) siblings.push(n.id);
        else map.set(n.parent, [n.id]);
      }
    return map;
  }

  /**
   * Evaluate a piecewise-linear driven-key curve.
   *
   * Supply a nonempty curve with strictly increasing finite source positions
   * and finite outputs. An absent source uses the first key. The endpoints hold
   * outside the authored interval. Interior samples use linear interpolation.
   */
  export function evaluateDrivenCurve(
    source: number | undefined,
    curve: IAutoMovieDrivenCurve,
  ): number {
    return prepareEvaluateDrivenCurve(curve)(source);
  }

  /** Prepare fixed driven keys and spans, deferring an invalid curve to use. */
  export function prepareEvaluateDrivenCurve(
    curve: IAutoMovieDrivenCurve,
  ): (source: number | undefined) => number {
    const prepared = deferPreparation(() => {
      validateDrivenCurve(curve);
      const { points } = curve;
      const from = points[0]!.source;
      const initial = points[0]!.output;
      const final = points[points.length - 1]!.output;
      const spans = points.slice(1).map(({ source, output }, i) => {
        const before = points[i]!;
        const span = source - before.source;
        const change = output - before.output;
        const start = before.source;
        const value = before.output;
        return {
          source,
          read: (x: number) => value + change * ((x - start) / span),
        };
      });
      const next = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        spans.length,
        (i) => spans[i]!.source,
      );
      return (source: number | undefined): number => {
        const x = source ?? from;
        if (x <= from) return initial;
        if (Number.isNaN(x)) return final;
        return spans[next(x)]?.read(x) ?? final;
      };
    });
    return (source) => prepared()(source);
  }

  /**
   * Format the animation pointer for a light's property.
   *
   * Escape the ID as one RFC 6901 token and append the typed property name.
   * Supply a nonempty light ID if the pointer must round-trip through the
   * parser.
   */
  export function formatLightPointer(
    light: string,
    property: AutoMovieLightProperty,
  ): string {
    return `/lights/${escapePointerSegment(light)}/${property}`;
  }

  /** Check whether a string is a declared animatable light property. */
  export function isLightProperty(
    property: string,
  ): property is AutoMovieLightProperty {
    return Object.hasOwn(AutoMovieEngineLightChannelProperties, property);
  }

  /**
   * Order value drivers so each producer precedes the drivers that read its
   * channels.
   *
   * Independent entries use the existing depth-first input order. A dependency
   * cycle throws. The result is a new list of the original descriptors.
   */
  export function orderValueDrivers(
    drivers: readonly IAutoMovieValueDriver[],
  ): IAutoMovieValueDriver[] {
    const producers: Map<string, number[]> = new Map();
    for (let index: number = 0; index < drivers.length; ++index)
      for (const key of outputsOf(drivers[index]!)) {
        const previous: number[] | undefined = producers.get(key);
        if (previous === undefined) producers.set(key, [index]);
        else previous.push(index);
      }
    const dependencies: number[][] = drivers.map(
      (driver: IAutoMovieValueDriver, index: number): number[] => {
        const required: Set<number> = new Set();
        for (const key of inputsOf(driver))
          for (const producer of producers.get(key) ?? [])
            if (producer !== index) required.add(producer);
        return [...required].sort(
          (left: number, right: number): number => left - right,
        );
      },
    );
    const color: number[] = new Array<number>(drivers.length).fill(0);
    const order: IAutoMovieValueDriver[] = [];
    function visit(index: number): void {
      if (color[index] === 2) return;
      if (color[index] === 1) throw new Error("driver dependency cycle");
      color[index] = 1;
      for (const dependency of dependencies[index]!) visit(dependency);
      color[index] = 2;
      order.push(drivers[index]!);
    }
    for (let index: number = 0; index < drivers.length; ++index) visit(index);
    return order;
  }

  /**
   * Read a canonical light property pointer, or return null for a malformed
   * address.
   *
   * The light ID must be nonempty and the property must be animatable. The
   * parser checks canonical RFC 6901 escaping. Callers resolve the resulting ID
   * against their staged lights.
   */
  export function parseLightPointer(
    pointer: string,
  ): IAutoMovieLightPointer | null {
    const segments: string[] = pointer.split("/");
    if (segments.length !== 4) return null;
    if (segments[0] !== "" || segments[1] !== "lights") return null;
    const property: string = segments[3]!;
    if (!isLightProperty(property)) return null;
    const light: string = unescapePointerSegment(segments[2]!);
    if (light.length === 0) return null;
    if (formatLightPointer(light, property) !== pointer) return null;
    return { light, property };
  }

  /**
   * Join a placement ID and a local child ID into the scene node name used by
   * scene lowering and animation.
   */
  export function placementChildNode(placement: string, child: string): string {
    return `${placementNodePrefix(placement)}${child}`;
  }

  /**
   * Return the shared node-name prefix for children of a placement.
   *
   * Append one slash to the supplied placement ID. Scene lowering, profile
   * binding and clip channels use this spelling.
   */
  export function placementNodePrefix(placement: string): string {
    return `${placement}/`;
  }

  /**
   * List the semantic node keys required to bind a profile.
   *
   * Preserve their first occurrence while deduplicating. Ignore global pointer
   * channels. Unsupported driver kinds throw.
   */
  export function profileSemanticKeys(profile: IAutoMovieProfile): string[] {
    const keys: string[] = [];
    const seen: Set<string> = new Set<string>();
    function add(key: string): void {
      if (seen.has(key)) return;
      seen.add(key);
      keys.push(key);
    }
    function addChannel(channel: IAutoMovieChannel): void {
      if (channel.kind === "node") add(channel.node);
    }

    for (const limit of profile.limits) addChannel(limit.channel);
    for (const driver of profile.drivers)
      switch (driver.type) {
        case "copy":
          add(driver.owner);
          add(driver.source);
          break;
        case "aim":
          add(driver.owner);
          add(driver.target);
          break;
        case "ik":
          driver.chain.forEach(add);
          add(driver.goal);
          if (driver.pole !== null && driver.pole.node !== null)
            add(driver.pole.node);
          break;
        case "parent":
          add(driver.owner);
          add(driver.parent);
          break;
        case "driven":
          addChannel(driver.output);
          addChannel(driver.source);
          break;
        default: {
          const unknown: IProfileSemanticKeysUnknown = driver as {
            type?: unknown;
          };
          throw new Error(`unknown driver type "${String(unknown.type)}"`);
        }
      }
    return keys;
  }

  /**
   * Read a required local transform by node ID from the supplied map.
   *
   * The returned transform is borrowed. If absent, the error names the ID and
   * diagnostic role. The default role describes a world-driver descendant.
   */
  export function readLocal(
    localById: Map<string, IAutoMovieTransform>,
    id: string,
    role: string = "world driver descendant local transform",
  ): IAutoMovieTransform {
    const local: IAutoMovieTransform | undefined = localById.get(id);
    if (local === undefined)
      throw new Error(`${role} node "${id}" was not provided`);
    return local;
  }

  /**
   * Read a required world matrix by node ID from the supplied map.
   *
   * The returned matrix is borrowed. If absent, the error names the ID, role
   * and owner. The owner defaults to world driver.
   */
  export function readWorld(
    world: Map<string, number[]>,
    id: string,
    role: string,
    owner: string = "world driver",
  ): number[] {
    const matrix: number[] | undefined = world.get(id);
    if (matrix === undefined)
      throw new Error(`${owner} ${role} node "${id}" was not provided`);
    return matrix;
  }

  /**
   * Rebuild descendants after an ancestor's world matrix changes.
   *
   * Use admitted local transforms and acyclic child lists. The supplied world
   * map is updated in place, and the ancestor entry is retained. A missing
   * descendant transform can throw after other descendants were updated.
   */
  export function recompose(
    id: string,
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
    childrenById: Map<string, string[]>,
  ): void {
    const parentWorld: number[] = readWorld(world, id, "recompose parent");
    for (const child of childrenById.get(id) ?? []) {
      const t: IAutoMovieTransform = readLocal(localById, child);
      const local: number[] = AutoMovieEngineMatrix4.compose(
        t.translation,
        t.rotation,
        t.scale,
      );
      world.set(child, AutoMovieEngineMatrix4.multiply(parentWorld, local));
      recompose(child, world, localById, childrenById);
    }
  }

  /**
   * Check the numeric range of a world-driver influence.
   *
   * Zero and one are admitted. Values outside that interval throw with the
   * supplied driver label.
   */
  export function validateInfluence(label: string, influence: number): void {
    if (influence < 0 || influence > 1)
      throw new Error(
        `world driver ${label} influence must be between 0 and 1, but was ${influence}`,
      );
  }

  function prepareSceneComposition(
    nodes: readonly IAutoMovieNode[],
  ): (locals: readonly (IAutoMovieTransform | undefined)[]) => Map<string, number[]> {
    const byId = indexNodes(nodes);
    const entries = nodes.map((node, index) => ({
      node,
      index,
      parent: node.parent === null ? -1 : byId.get(node.parent)!.index,
      rest: deferPreparation(() =>
        AutoMovieEngineMatrix4.compose(
          node.transform.translation,
          node.transform.rotation,
          node.transform.scale,
        ),
      ),
    }));
    const order: (typeof entries)[number][] = [];
    const colour = new Uint8Array(entries.length);
    function visit(index: number): void {
      if (colour[index] === 2) return;
      const entry = entries[index]!;
      if (colour[index] === 1)
        throw new Error(`node parent cycle includes "${entry.node.id}"`);
      colour[index] = 1;
      if (entry.parent !== -1) visit(entry.parent);
      colour[index] = 2;
      order.push(entry);
    }
    for (const { index } of entries) visit(index);

    return (locals): Map<string, number[]> => {
      const matrices: number[][] = [];
      const world = new Map<string, number[]>();
      for (const { node, index, parent, rest } of order) {
        const transform = locals[index];
        const local = transform === undefined
          ? rest()
          : AutoMovieEngineMatrix4.compose(
              transform.translation,
              transform.rotation,
              transform.scale,
            );
        const matrix = parent === -1
          ? transform === undefined
            ? [...local]
            : local
          : AutoMovieEngineMatrix4.multiply(matrices[parent]!, local);
        matrices[index] = matrix;
        world.set(node.id, matrix);
      }
      return world;
    };
  }

  function deferPreparation<Value>(prepare: () => Value): () => Value {
    try {
      const value = prepare();
      return () => value;
    } catch (error) {
      return (): never => {
        throw error;
      };
    }
  }

  function prepareResolveWorldDrivers(
    drivers: readonly IAutoMovieDriver[],
    childrenById: Map<string, string[]>,
  ): (
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
  ) => IAutoMovieDriver[] {
    type Drive = (
      world: Map<string, number[]>,
      localById: Map<string, IAutoMovieTransform>,
    ) => void;
    const read: Drive[] = [];
    const deferred: IAutoMovieDriver[] = [];
    for (const d of drivers)
      if (d.type === "aim")
        read.push((world, local) => applyAim(d, world, local, childrenById));
      else if (d.type === "parent")
        read.push((world, local) => applyParent(d, world, local, childrenById));
      else if (d.type === "ik" && d.solver === "twoBone" && d.chain.length === 3)
        read.push((world, local) => applyTwoBoneIK(d, world, local, childrenById));
      else if (d.type === "ik" && (d.solver === "ccd" || d.solver === "fabrik"))
        read.push((world, local) => applyIterativeIK(d, world, local, childrenById));
      else deferred.push(d);
    return (world, local) => {
      for (const drive of read) drive(world, local);
      return [...deferred];
    };
  }

  function applyKeyedChannelLimit(
    value: number[],
    limit: IAutoMovieChannelLimit,
    key: string,
  ): IAutoMovieClampOutcome {
    validateBoundWidth(limit.min, key, "min", value.length);
    validateBoundWidth(limit.max, key, "max", value.length);
    validateOrderedBounds(limit.min, limit.max, key);

    const out: number[] = value.slice();
    const violations: IAutoMovieClampViolation[] = [];
    for (let i: number = 0; i < out.length; ++i) {
      const lo: number | null =
        limit.min === null ? null : (limit.min[i] ?? null);
      if (lo !== null && out[i]! < lo) {
        violations.push({
          component: i,
          bound: "min",
          limit: lo,
          actual: out[i]!,
        });
        out[i] = lo;
      }
      const hi: number | null =
        limit.max === null ? null : (limit.max[i] ?? null);
      if (hi !== null && out[i]! > hi) {
        violations.push({
          component: i,
          bound: "max",
          limit: hi,
          actual: out[i]!,
        });
        out[i] = hi;
      }
    }
    return { value: out, violations };
  }

  /*
   * Default finite iteration budget when the driver leaves iterations null. It
   * bounds solver work without promising convergence for every chain.
   */
  const DEFAULT_ITERATIONS: number = 10;

  /*
   * Tip-to-goal early-out tolerance in metres; this numeric residual does not
   * certify a visual threshold or joint range of motion.
   */
  const CONVERGENCE_EPSILON: number = 1e-6;

  /*
   * Deterministic fallback direction for the measure-zero degenerate where a
   * FABRIK pass lands two adjacent joints on the same point (the segment
   * direction is undefined). Any fixed unit vector restores totality without
   * hurting determinism.
   */
  const FALLBACK_DIR: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  function readIterations(iterations: number | null): number {
    if (iterations === null) return DEFAULT_ITERATIONS;
    if (iterations <= 0)
      throw new Error(
        `world driver iterative IK iterations must be a positive integer within the safe-integer range, but was ${iterations}`,
      );
    return iterations;
  }

  /*
   * Cyclic coordinate descent: back-to-front, rotate each joint so the tip swings
   * toward the goal, positions only (rotations are lowered afterward).
   */
  function solveCcd(
    before: readonly IAutoMovieVector3[],
    goal: IAutoMovieVector3,
    iterations: number,
  ): IAutoMovieVector3[] {
    const p: { x: number; y: number; z: number }[] = before.map(
      (v: IAutoMovieVector3): { x: number; y: number; z: number } => ({ ...v }),
    );
    const tip: number = p.length - 1;
    for (let it: number = 0; it < iterations; ++it) {
      if (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(p[tip]!, goal),
        ) <= CONVERGENCE_EPSILON
      )
        break;
      for (let j: number = tip - 1; j >= 0; --j) {
        // A degenerate direction (tip or goal exactly on the pivot) normalizes to
        // the zero vector, and rotationBetween of a zero vector is the identity.
        // The pivot simply contributes nothing that sweep, no guard needed.
        const rot: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.subtract(p[tip]!, p[j]!),
          ),
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.subtract(goal, p[j]!),
          ),
        );
        for (let k: number = j + 1; k <= tip; ++k)
          p[k] = AutoMovieEngineVector3.add(
            p[j]!,
            AutoMovieEngineQuaternion.rotateVector(
              rot,
              AutoMovieEngineVector3.subtract(p[k]!, p[j]!),
            ),
          );
      }
    }
    return p;
  }

  /*
   * FABRIK: alternate backward (tip pinned to the goal) and forward (root pinned
   * home) passes that re-place each joint at its exact segment length. A goal
   * beyond total reach resolves directly as full extension toward it: FABRIK's
   * canonical unreachable handling, and exactly "the chain points at what it
   * cannot touch".
   */
  function solveFabrik(
    before: readonly IAutoMovieVector3[],
    lengths: readonly number[],
    goal: IAutoMovieVector3,
    iterations: number,
  ): IAutoMovieVector3[] {
    const p: { x: number; y: number; z: number }[] = before.map(
      (v: IAutoMovieVector3): { x: number; y: number; z: number } => ({ ...v }),
    );
    const tip: number = p.length - 1;
    const root: ISolveFabrikRoot = { ...p[0]! };
    const total: number = lengths.reduce(
      (sum: number, l: number): number => sum + l,
      0,
    );
    const toGoal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal,
      root,
    );
    const goalDistance: number = AutoMovieEngineVector3.length(toGoal);

    if (goalDistance >= total) {
      // Segment lengths are validated strictly positive, so total > 0 and the
      // division below is always safe here.
      const dir: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        toGoal,
        1 / goalDistance,
      );
      let cumulative: number = 0;
      for (let i: number = 1; i <= tip; ++i) {
        cumulative += lengths[i - 1]!;
        p[i] = AutoMovieEngineVector3.add(
          root,
          AutoMovieEngineVector3.scale(dir, cumulative),
        );
      }
      return p;
    }

    for (let it: number = 0; it < iterations; ++it) {
      if (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(p[tip]!, goal),
        ) <= CONVERGENCE_EPSILON
      )
        break;
      // backward: pin the tip on the goal, walk to the root
      p[tip] = { ...goal };
      for (let j: number = tip - 1; j >= 0; --j)
        p[j] = AutoMovieEngineVector3.add(
          p[j + 1]!,
          AutoMovieEngineVector3.scale(
            unitOr(AutoMovieEngineVector3.subtract(p[j]!, p[j + 1]!)),
            lengths[j]!,
          ),
        );
      // forward: pin the root home, walk to the tip
      p[0] = { ...root };
      for (let j: number = 1; j <= tip; ++j)
        p[j] = AutoMovieEngineVector3.add(
          p[j - 1]!,
          AutoMovieEngineVector3.scale(
            unitOr(AutoMovieEngineVector3.subtract(p[j]!, p[j - 1]!)),
            lengths[j - 1]!,
          ),
        );
    }
    return p;
  }

  /*
   * Unit vector of `v`, or the deterministic fallback when `v` is degenerate.
   */
  function unitOr(v: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.length(v) < 1e-12
      ? FALLBACK_DIR
      : AutoMovieEngineVector3.normalize(v);
  }

  // The exact shortest-arc rotation now lives in worldShared.rotationBetween,
  // promoted there (#643) so the iterative solvers, the analytic twoBone
  // lowering, and the aim driver all share one deadzone-free implementation.

  /*
   * Lower the positional solve into the world map: each non-tip joint's rotation
   * gets its segment's shortest-arc delta, everything blends by `influence`, and
   * the tip's subtree recomposes (the two-bone convention).
   */
  function writeChain(
    d: IAutoMovieIKDriver,
    world: Map<string, number[]>,
    matrices: readonly number[][],
    before: readonly IAutoMovieVector3[],
    after: readonly IAutoMovieVector3[],
    childrenById: Map<string, string[]>,
    localById: Map<string, IAutoMovieTransform>,
  ): void {
    const t: number = d.influence;
    const tip: number = d.chain.length - 1;
    for (let j: number = 0; j <= tip; ++j) {
      const dec: IWriteChainDec = AutoMovieEngineMatrix4.decompose(
        matrices[j]!,
      );
      const rotation: IAutoMovieQuaternion =
        j < tip
          ? AutoMovieEngineQuaternion.prepareSlerp(
              dec.rotation,
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineMath.rotationBetween(
                  unitOr(
                    AutoMovieEngineVector3.subtract(before[j + 1]!, before[j]!),
                  ),
                  unitOr(
                    AutoMovieEngineVector3.subtract(after[j + 1]!, after[j]!),
                  ),
                ),
                dec.rotation,
              ),
            )(t)
          : dec.rotation;
      world.set(
        d.chain[j]!,
        AutoMovieEngineMatrix4.compose(
          blendVec(before[j]!, after[j]!, t),
          rotation,
          dec.scale,
        ),
      );
    }
    recompose(d.chain[tip]!, world, localById, childrenById);
  }

  interface ISolveFabrikRoot {
    x: number;
    y: number;
    z: number;
  }

  interface IWriteChainDec {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  }

  function indexNodes(
    nodes: readonly IAutoMovieNode[],
  ): Map<string, IIndexNodesResultEntry> {
    const byId: Map<string, IIndexNodesByIdEntry> = new Map<
      string,
      { node: IAutoMovieNode; index: number }
    >();
    nodes.forEach((node: IAutoMovieNode, index: number): void => {
      const existing: IIndexNodesExisting | undefined = byId.get(node.id);
      if (existing !== undefined)
        throw new Error(
          `node id "${node.id}" is duplicated at nodes[${index}].id; first declared at nodes[${existing.index}].id`,
        );
      byId.set(node.id, { node, index });
    });
    nodes.forEach((node: IAutoMovieNode, index: number): void => {
      if (node.parent !== null && !byId.has(node.parent))
        throw new Error(
          `node "${node.id}" references missing parent "${node.parent}" at nodes[${index}].parent`,
        );
    });
    return byId;
  }

  interface IIndexNodesResultEntry {
    node: IAutoMovieNode;
    index: number;
  }

  interface IIndexNodesByIdEntry {
    node: IAutoMovieNode;
    index: number;
  }

  interface IIndexNodesExisting {
    node: IAutoMovieNode;
    index: number;
  }

  /*
   * The two channel-space drivers this pass resolves (no world transform needed).
   */
  type ValueDriver = IAutoMovieCopyDriver | IAutoMovieDrivenDriver;

  // copy

  function applyCopy(
    d: IAutoMovieCopyDriver,
    sampled: Map<string, IAutoMovieSampledChannel>,
    nodesById: Map<string, IAutoMovieNode>,
  ): void {
    prepareApplyCopy(d, nodesById)(sampled);
  }

  function prepareApplyCopy(
    d: IAutoMovieCopyDriver,
    nodesById: Map<string, IAutoMovieNode>,
  ): (sampled: Map<string, IAutoMovieSampledChannel>) => void {
    const paths = ["translation", "rotation", "scale"] as const;
    const influence = d.influence;
    const admit = deferPreparation(() => validateCopyInfluence(influence));
    const writes = paths.filter((path) => d[path]).map((path) => {
      const key = `node:${d.owner}:${path}`;
      const owner = prepareReadTRS(d.owner, key, "owner", path, nodesById);
      const source = prepareReadTRS(
        d.source,
        `node:${d.source}:${path}`,
        "source",
        path,
        nodesById,
      );
      const channel: IAutoMovieChannel = { kind: "node", node: d.owner, path };
      const blend = path === "rotation"
        ? (a: number[], b: number[]) =>
            prepareSlerpChannelValues(a, b)(influence)
        : (a: number[], b: number[]) => lerpChannelValues(a, b, influence);
      return (sampled: Map<string, IAutoMovieSampledChannel>): void =>
        setChannel(
          sampled,
          key,
          channel,
          blend(owner(sampled), source(sampled)),
        );
    });
    return (sampled): void => {
      admit();
      for (const write of writes) write(sampled);
    };
  }

  function validateCopyInfluence(influence: number): void {
    if (influence < 0)
      throw new Error(
        `copy driver influence must be between 0 and 1, but was ${influence}`,
      );
    if (influence > 1)
      throw new Error(
        `copy driver influence must be between 0 and 1, but was ${influence}`,
      );
  }

  /*
   * Current value of a node TRS channel: the sampled override, else rest pose.
   */
  function prepareReadTRS(
    node: string,
    key: string,
    role: "owner" | "source",
    path: "translation" | "rotation" | "scale",
    nodesById: Map<string, IAutoMovieNode>,
  ): (sampled: Map<string, IAutoMovieSampledChannel>) => number[] {
    const nodeDef: IAutoMovieNode | undefined = nodesById.get(node);
    if (nodeDef === undefined)
      return (): never => {
      throw new Error(`copy driver ${role} node "${node}" was not provided`);
    };
    const rest = deferPreparation(() => {
      const t = nodeDef.transform;
      if (path === "translation")
        return [t.translation.x, t.translation.y, t.translation.z];
      if (path === "rotation")
        return [t.rotation.x, t.rotation.y, t.rotation.z, t.rotation.w];
      return [t.scale.x, t.scale.y, t.scale.z];
    });
    return (sampled) => {
      const hit = sampled.get(key);
      if (hit === undefined) return rest();
      validateCopySampledValue(role, path, hit.value);
      return hit.value;
    };
  }

  function validateCopySampledValue(
    role: "owner" | "source",
    path: "translation" | "rotation" | "scale",
    value: number[],
  ): void {
    const expected: 3 | 4 = COPY_SAMPLE_WIDTHS[path];
    if (value.length !== expected)
      throw new Error(
        `copy driver ${role} ${path} value must contain exactly ${expected} entries, but had ${value.length}`,
      );
  }

  const COPY_SAMPLE_WIDTHS: ICopySampleWidths = {
    translation: 3,
    rotation: 4,
    scale: 3,
  } as const;

  // driven

  function applyDriven(
    d: IAutoMovieDrivenDriver,
    sampled: Map<string, IAutoMovieSampledChannel>,
  ): void {
    prepareApplyDriven(d)(sampled);
  }

  function prepareApplyDriven(
    d: IAutoMovieDrivenDriver,
  ): (sampled: Map<string, IAutoMovieSampledChannel>) => void {
    const input = channelKey(d.source);
    const output = channelKey(d.output);
    const evaluate = d.curve !== null && d.curve !== undefined
      ? prepareEvaluateDrivenCurve(d.curve)
      : prepareRemapDriven(d);
    return (sampled): void => {
      validateDrivenOutputChannel(d.output, output, sampled);
      const src = sampled.get(input);
      const source = src === undefined
        ? undefined
        : readDrivenSourceValue(src.value);
      setChannel(sampled, output, d.output, [evaluate(source)]);
    };
  }

  /*
   * A driven driver computes ONE scalar (the interface contract: "one scalar
   * channel computed from another"), so its output must be a scalar-width
   * channel. Node TRS channels are rejected outright: composing `[y]` into world
   * matrices downstream is silent NaN poisoning with no violation (#1055). Node
   * `weights` is variable-width, so it is judged by the width actually in play
   * (#1100): an already-sampled multi-morph array must not be narrowed to `[y]`,
   * while a width-1 array (or an unsampled channel, where the driver CREATES the
   * scalar weights exactly as a width-1 clip track would) is the classic
   * single-morph corrective driver and folds into `resolveFrame`'s weights. (A
   * scalar JSON pointer is NOT a remedy for in-engine consumers: pointer channels
   * never fold into node outputs.) Mirrors the width gate `readDrivenSourceValue`
   * applies to the source.
   */
  function validateDrivenOutputChannel(
    output: IAutoMovieChannel,
    key: string,
    sampled: Map<string, IAutoMovieSampledChannel>,
  ): void {
    if (output.kind === "node") {
      if (output.path !== "weights")
        throw new Error(
          `driven driver output must be a scalar channel, but addressed node "${output.node}" ${output.path}; a width-1 write into a TRS channel would NaN-poison the composed world matrices`,
        );
      const existing: IAutoMovieSampledChannel | undefined = sampled.get(key);
      if (existing !== undefined && existing.value.length !== 1)
        throw new Error(
          `driven driver output "node:${output.node}:weights" must stay scalar-width, but the sampled weights carry ${existing.value.length} morph targets: a scalar write would silently narrow them`,
        );
      return;
    }
    if (output.valueType !== "scalar")
      throw new Error(
        `driven driver output must be a scalar channel, but pointer "${output.pointer}" has valueType "${output.valueType}"`,
      );
  }

  function readDrivenSourceValue(value: number[]): number {
    validateDrivenSourceValue(value);
    return value[0]!;
  }

  function validateDrivenSourceValue(value: number[]): void {
    if (value.length !== 1)
      throw new Error(
        `driven driver source value must contain exactly 1 entry, but had ${value.length}`,
      );
  }

  function prepareRemapDriven(
    d: IAutoMovieDrivenDriver,
  ): (source: number | undefined) => number {
    const { inRange, outRange }: IAutoMovieDrivenDriver = d;
    if (inRange === undefined || outRange === undefined)
      return (): never => {
      throw new Error(
        "driven driver without a curve requires inRange and outRange",
      );
    };
    const start = inRange.from;
    const span = inRange.to - start;
    const constant = inRange.to === start;
    const output = outRange.from;
    const change = outRange.to - output;
    const clamp = d.clamp ?? false;
    return (source) => {
      const t = constant ? 0 : ((source ?? start) - start) / span;
      const tc = clamp ? Math.min(1, Math.max(0, t)) : t;
      return output + change * tc;
    };
  }

  // shared

  function setChannel(
    sampled: Map<string, IAutoMovieSampledChannel>,
    key: string,
    channel: IAutoMovieSampledChannel["channel"],
    value: number[],
  ): void {
    const existing: IAutoMovieSampledChannel | undefined = sampled.get(key);
    if (existing !== undefined) existing.value = value;
    else sampled.set(key, { channel, value });
  }

  interface ICopySampleWidths {
    readonly translation: 3;
    readonly rotation: 4;
    readonly scale: 3;
  }

  /*
   * One limit to apply, tagged with the profile it came from (null = direct).
   */
  interface ILimitEntry {
    limit: IAutoMovieChannelLimit;
    profile: string | null;
  }

  function toVec3(a: number[]): IToVec3Result {
    return { x: a[0]!, y: a[1]!, z: a[2]! };
  }

  function toQuat(a: number[]): IToQuatResult {
    return {
      x: a[0]!,
      y: a[1]!,
      z: a[2]!,
      w: a[3]!,
    };
  }

  function validateSampledNodeChannels(
    sampled: Map<string, IAutoMovieSampledChannel>,
    nodesById: Map<string, IAutoMovieNode>,
  ): void {
    for (const [key, hit] of sampled) {
      if (hit.channel.kind !== "node") continue;
      if (!nodesById.has(hit.channel.node))
        throw new Error(
          `sampled channel "${key}" references missing node "${hit.channel.node}"`,
        );
    }
  }

  interface IToVec3Result {
    x: number;
    y: number;
    z: number;
  }

  interface IToQuatResult {
    x: number;
    y: number;
    z: number;
    w: number;
  }

  function applyAim(
    d: IAutoMovieAimDriver,
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
    childrenById: Map<string, string[]>,
  ): void {
    validateInfluence("aim", d.influence);
    validateAimVector("aimAxis", d.aimAxis);
    validateAimVector("upAxis", d.upAxis);
    validateAimVector("worldUp", d.worldUp);
    const dec: IApplyAimDec = AutoMovieEngineMatrix4.decompose(
      readWorld(world, d.owner, "aim owner"),
    );
    const dir: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineMatrix4.position(readWorld(world, d.target, "aim target")),
      dec.position,
    );
    const aimed: IAutoMovieQuaternion = aimRotation(
      dir,
      d.aimAxis,
      d.upAxis,
      d.worldUp,
    );
    const blended: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
      dec.rotation,
      aimed,
    )(d.influence);
    world.set(
      d.owner,
      AutoMovieEngineMatrix4.compose(dec.position, blended, dec.scale),
    );
    recompose(d.owner, world, localById, childrenById);
  }

  /*
   * Child-Of: the owner inherits the parent node's world frame, component by
   * component (translation / rotation / scale), keeping its own value for the
   * components the flags leave off. Then its subtree recomposes.
   */
  function applyParent(
    d: IAutoMovieParentDriver,
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
    childrenById: Map<string, string[]>,
  ): void {
    const own: IApplyParentOwn = AutoMovieEngineMatrix4.decompose(
      readWorld(world, d.owner, "parent owner"),
    );
    const par: IApplyParentPar = AutoMovieEngineMatrix4.decompose(
      readWorld(world, d.parent, "parent parent"),
    );
    world.set(
      d.owner,
      AutoMovieEngineMatrix4.compose(
        d.translation ? par.position : own.position,
        d.rotation ? par.rotation : own.rotation,
        d.scale ? par.scale : own.scale,
      ),
    );
    recompose(d.owner, world, localById, childrenById);
  }

  /*
   * Analytic two-bone IK: rotate a 3-node limb (`root → mid → tip`) so the tip
   * reaches `goal`, bending in the plane the pole picks (or the limb's current
   * plane). The interior angles come from the law of cosines over the two bone
   * lengths and the (reach-clamped) root→goal distance; the tip lands on the goal
   * exactly when the goal is reachable. Bone lengths are preserved, the result is
   * blended by `influence`, and the tip's subtree recomposes.
   *
   * Operates directly on the chain's world matrices (the renderer consumes world
   * transforms), so it needs no world→local round-trip.
   */
  function applyTwoBoneIK(
    d: IAutoMovieIKDriver,
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
    childrenById: Map<string, string[]>,
  ): void {
    validateInfluence("two-bone IK", d.influence);
    const rootId: string = d.chain[0]!;
    const midId: string = d.chain[1]!;
    const tipId: string = d.chain[2]!;
    const rootM: number[] = readWorld(world, rootId, "two-bone IK root");
    const midM: number[] = readWorld(world, midId, "two-bone IK mid");
    const tipM: number[] = readWorld(world, tipId, "two-bone IK tip");
    const rootP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(rootM);
    const midP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(midM);
    const tipP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(tipM);
    const goalP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(
      readWorld(world, d.goal, "two-bone IK goal"),
    );

    const upper: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      midP,
      rootP,
    );
    const lower: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      tipP,
      midP,
    );
    const l1: number = AutoMovieEngineVector3.length(upper);
    const l2: number = AutoMovieEngineVector3.length(lower);
    if (l1 <= 0)
      throw new Error(
        `world driver two-bone IK upper bone length must be > 0, but was ${l1}`,
      );
    if (l2 <= 0)
      throw new Error(
        `world driver two-bone IK lower bone length must be > 0, but was ${l2}`,
      );

    const toGoal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goalP,
      rootP,
    );
    const goalLen: number = AutoMovieEngineVector3.length(toGoal);
    const reach: number = clamp(
      goalLen,
      Math.abs(l1 - l2) + 1e-5,
      l1 + l2 - 1e-5,
    );
    const dir: IAutoMovieVector3 =
      goalLen < 1e-8
        ? AutoMovieEngineVector3.normalize(upper)
        : AutoMovieEngineVector3.scale(toGoal, 1 / goalLen);

    // Bend plane: from the pole (when one is wired) else the limb's current bend.
    const poleRef: IAutoMovieVector3 =
      d.pole !== null && d.pole.node !== null
        ? AutoMovieEngineVector3.subtract(
            AutoMovieEngineMatrix4.position(
              readWorld(world, d.pole.node, "two-bone IK pole"),
            ),
            rootP,
          )
        : upper;
    let axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(dir, poleRef);
    if (AutoMovieEngineVector3.length(axis) < 1e-8) axis = anyPerp(dir);
    if (d.pole !== null && d.pole.angle !== 0)
      axis = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle(dir)(d.pole.angle),
        axis,
      );
    axis = AutoMovieEngineVector3.normalize(axis);

    const cosRoot: number = clamp(
      (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach),
      -1,
      1,
    );
    const bend: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
      (Math.acos(cosRoot) * 180) / Math.PI,
    );
    const newMid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rootP,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(bend, dir),
        l1,
      ),
    );
    const newTip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rootP,
      AutoMovieEngineVector3.scale(dir, reach),
    );

    const rootDelta: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
      AutoMovieEngineVector3.normalize(upper),
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(newMid, rootP),
      ),
    );
    const midDelta: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
      AutoMovieEngineVector3.normalize(lower),
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(newTip, newMid),
      ),
    );
    const rootDec: IApplyTwoBoneIKRootDec =
      AutoMovieEngineMatrix4.decompose(rootM);
    const midDec: IApplyTwoBoneIKMidDec = AutoMovieEngineMatrix4.decompose(
      midM,
    );
    const tipDec: IApplyTwoBoneIKTipDec = AutoMovieEngineMatrix4.decompose(
      tipM,
    );
    const t: number = d.influence;

    world.set(
      rootId,
      AutoMovieEngineMatrix4.compose(
        rootP,
        AutoMovieEngineQuaternion.prepareSlerp(
          rootDec.rotation,
          AutoMovieEngineQuaternion.multiply(rootDelta, rootDec.rotation),
        )(t),
        rootDec.scale,
      ),
    );
    world.set(
      midId,
      AutoMovieEngineMatrix4.compose(
        blendVec(midP, newMid, t),
        AutoMovieEngineQuaternion.prepareSlerp(
          midDec.rotation,
          AutoMovieEngineQuaternion.multiply(midDelta, midDec.rotation),
        )(t),
        midDec.scale,
      ),
    );
    world.set(
      tipId,
      AutoMovieEngineMatrix4.compose(
        blendVec(tipP, newTip, t),
        tipDec.rotation,
        tipDec.scale,
      ),
    );
    recompose(tipId, world, localById, childrenById);
  }

  function clamp(x: number, lo: number, hi: number): number {
    return Math.min(hi, Math.max(lo, x));
  }

  function validateAimVector(
    label: "aimAxis" | "upAxis" | "worldUp",
    value: IAutoMovieVector3,
  ): void {
    if (AutoMovieEngineVector3.length(value) === 0)
      throw new Error(`world driver aim ${label} must be non-zero`);
  }

  /*
   * Some unit vector perpendicular to `v` (for a straight limb's free bend).
   */
  function anyPerp(v: IAutoMovieVector3): IAutoMovieVector3 {
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.cross(v, {
      x: 0,
      y: 1,
      z: 0,
    });
    return AutoMovieEngineVector3.length(c) > 1e-6
      ? AutoMovieEngineVector3.normalize(c)
      : AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(v, { x: 1, y: 0, z: 0 }),
        );
  }

  /*
   * The world-space orientation that points `aimAxis` (owner-local) along `dir`,
   * then twists about `dir` to bring `upAxis` as close as possible to `worldUp`
   * (the standard two-step aim constraint). If `worldUp` (or the rolled up
   * vector) is parallel to `dir` the roll is undefined and skipped.
   */
  function aimRotation(
    dir: IAutoMovieVector3,
    aimAxis: IAutoMovieVector3,
    upAxis: IAutoMovieVector3,
    worldUp: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const f: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(dir);
    const r1: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
      AutoMovieEngineVector3.normalize(aimAxis),
      f,
    );

    const desired: IAutoMovieVector3 = projectPerp(worldUp, f);
    const current: IAutoMovieVector3 = projectPerp(
      AutoMovieEngineQuaternion.rotateVector(r1, upAxis),
      f,
    );
    const dl: number = AutoMovieEngineVector3.length(desired);
    const cl: number = AutoMovieEngineVector3.length(current);
    if (dl < 1e-8 || cl < 1e-8) return r1;

    const du: IAutoMovieVector3 = AutoMovieEngineVector3.scale(desired, 1 / dl);
    const cu: IAutoMovieVector3 = AutoMovieEngineVector3.scale(current, 1 / cl);
    const cos: number = Math.max(
      -1,
      Math.min(1, AutoMovieEngineVector3.dot(cu, du)),
    );
    const sin: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.cross(cu, du),
      f,
    );
    const r2: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(f)(
      (Math.atan2(sin, cos) * 180) / Math.PI,
    );
    return AutoMovieEngineQuaternion.multiply(r2, r1);
  }

  /*
   * Component of `v` perpendicular to the unit axis `f`.
   */
  function projectPerp(
    v: IAutoMovieVector3,
    f: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(f, AutoMovieEngineVector3.dot(v, f)),
    );
  }

  interface IApplyAimDec {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  }

  interface IApplyParentOwn {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  }

  interface IApplyParentPar {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  }

  interface IApplyTwoBoneIKRootDec {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  }

  interface IApplyTwoBoneIKMidDec {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  }

  interface IApplyTwoBoneIKTipDec {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  }

  /*
   * Lower a prop's articulation joints under its placement: ids and parent refs
   * take the placement prefix, a `null` parent seats directly under the placement
   * group (props declare their own root joint: no synthetic root is added, unlike
   * the skeleton lowering), and every other node field (kind, transform, payload
   * refs) carries verbatim (`forgeProp` already gated well-formedness).
   */
  function lowerArticulationNodes(
    articulation: IAutoMoviePropArticulation,
    prefix: string,
    rootParent: string,
  ): IAutoMovieNode[] {
    return articulation.nodes.map(
      (
        node: IAutoMovieNode,
      ): {
        id: string;
        parent: string;
        name: string | null;
        kind: AutoMovieNodeKind;
        transform: IAutoMovieTransform;
        mesh: string | null;
        camera: string | null;
        light: string | null;
        skin: string | null;
      } => ({
        ...node,
        id: `${prefix}${node.id}`,
        parent: node.parent === null ? rootParent : `${prefix}${node.parent}`,
      }),
    );
  }

  function validateBoundWidth(
    bounds: (number | null)[] | null,
    key: string,
    side: "min" | "max",
    width: number,
  ): void {
    if (bounds === null) return;
    for (let i: number = 0; i < bounds.length; ++i) {
      const bound: number | null | undefined = bounds[i];
      if (bound === null) continue;
      if (i >= width)
        throw new Error(
          `channel limit "${key}" ${side}[${i}] is outside value width ${width}, but was ${bound}`,
        );
    }
  }

  function validateOrderedBounds(
    min: (number | null)[] | null,
    max: (number | null)[] | null,
    key: string,
  ): void {
    if (min === null || max === null) return;
    const length: number = Math.max(min.length, max.length);
    for (let i: number = 0; i < length; ++i) {
      const lo: number | null = min[i] ?? null;
      const hi: number | null = max[i] ?? null;
      if (lo !== null && hi !== null && lo > hi)
        throw new Error(
          `channel limit "${key}" min[${i}] must be <= max[${i}], but was ${lo} > ${hi}`,
        );
    }
  }

  /*
   * The light's placement at this instant: the staged transform with whichever of
   * its translation and rotation a track wrote.
   *
   * `scale` is deliberately not animatable and is carried through untouched. A
   * punctual light has no extent for a scale to mean anything about — `three.js`
   * reads none of it, and glTF's `KHR_lights_punctual` defines none — so an
   * animatable scale axis would be a channel that validates, applies, and changes
   * no frame, which is the false green #1339 named.
   *
   * A transform no track touched is returned BY IDENTITY, the same guarantee
   * `resolveShotLighting` gives for a whole light: a shot that dims a lamp
   * without moving it leaves the very transform object the scene staged, so
   * nothing downstream can mistake a re-boxed copy for a move.
   */
  function applyLightTransformOverride(
    transform: IAutoMovieTransform,
    override: IAutoMovieLightOverride,
  ): IAutoMovieTransform {
    return override.position === undefined && override.rotation === undefined
      ? transform
      : {
          translation: override.position ?? transform.translation,
          rotation: override.rotation ?? transform.rotation,
          scale: transform.scale,
        };
  }

  interface IApplyLightOverrideBase {
    shadow?: IAutoMovieLightShadow | undefined;
    castShadow?: boolean | undefined;
    id: string;
    transform: IAutoMovieTransform;
    color: IAutoMovieColor;
    intensity: number;
  }

  /*
   * Remap every node reference one driver carries, exhaustively by type.
   */
  function mapDriver(
    driver: IAutoMovieDriver,
    mapNode: (key: string) => string,
    mapChannel: (channel: IAutoMovieChannel) => IAutoMovieChannel,
  ): IAutoMovieDriver {
    switch (driver.type) {
      case "copy":
        return {
          ...driver,
          owner: mapNode(driver.owner),
          source: mapNode(driver.source),
        };
      case "aim":
        return {
          ...driver,
          owner: mapNode(driver.owner),
          target: mapNode(driver.target),
        };
      case "ik":
        return {
          ...driver,
          chain: driver.chain.map(mapNode),
          goal: mapNode(driver.goal),
          pole:
            driver.pole === null
              ? null
              : {
                  ...driver.pole,
                  node:
                    driver.pole.node === null ? null : mapNode(driver.pole.node),
                },
        };
      case "parent":
        return {
          ...driver,
          owner: mapNode(driver.owner),
          parent: mapNode(driver.parent),
        };
      case "driven":
        return {
          ...driver,
          output: mapChannel(driver.output),
          source: mapChannel(driver.source),
        };
      default: {
        const unknown: IMapDriverUnknown = driver as { type?: unknown };
        throw new Error(`unknown driver type "${String(unknown.type)}"`);
      }
    }
  }

  interface IMapDriverUnknown {
    type?: unknown;
  }

  /*
   * The weighted form for one coordinate whose own subtraction overflowed while
   * both endpoints are representable; the endpoints then have opposite signs, so
   * weighting before adding keeps the convex blend in range. Infinite endpoints
   * keep the usual IEEE result.
   */
  function recoverBlend(
    from: number,
    to: number,
    difference: number,
    result: number,
    t: number,
  ): number {
    return Math.abs(difference) === Infinity &&
      Math.abs(from) !== Infinity &&
      Math.abs(to) !== Infinity
      ? (1 - t) * from + t * to
      : result;
  }

  function validateDrivenCurve(curve: IAutoMovieDrivenCurve): void {
    if (curve.points.length === 0)
      throw new Error(
        "driven driver curve.points must contain at least one point",
      );

    let previousSource: number | null = null;
    for (let i: number = 0; i < curve.points.length; ++i) {
      const point: IAutoMovieDrivenCurvePoint = curve.points[i]!;
      if (previousSource !== null && point.source <= previousSource)
        throw new Error(
          `driven driver curve.points source values must be strictly increasing, but point ${i} was ${point.source} after ${previousSource}`,
        );
      previousSource = point.source;
    }
  }

  /*
   * RFC-6901: `~` becomes `~0` and `/` becomes `~1`, in that order.
   */
  function escapePointerSegment(segment: string): string {
    return segment.replaceAll("~", "~0").replaceAll("/", "~1");
  }

  function trsKeys(node: string, flags: ITrsKeysFlags): string[] {
    const keys: string[] = [];
    if (flags.translation) keys.push(`node:${node}:translation`);
    if (flags.rotation) keys.push(`node:${node}:rotation`);
    if (flags.scale) keys.push(`node:${node}:scale`);
    return keys;
  }

  function outputsOf(driver: IAutoMovieValueDriver): string[] {
    return driver.type === "copy"
      ? trsKeys(driver.owner, driver)
      : [channelKey(driver.output)];
  }

  function inputsOf(driver: IAutoMovieValueDriver): string[] {
    return driver.type === "copy"
      ? trsKeys(driver.source, driver)
      : [channelKey(driver.source)];
  }

  interface ITrsKeysFlags {
    translation: boolean;
    rotation: boolean;
    scale: boolean;
  }

  /*
   * RFC-6901: `~1` becomes `/` and `~0` becomes `~`, in that order.
   */
  function unescapePointerSegment(segment: string): string {
    return segment.replaceAll("~1", "/").replaceAll("~0", "~");
  }

  interface IProfileSemanticKeysUnknown {
    type?: unknown;
  }
}
