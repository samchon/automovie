import {
  AutoMovieGeometryModel,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartInput,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartUse,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieSite,
} from "@automovie/interface";

import { equalValues } from "../../records/equalValues";
import type { IBoundPartReference } from "./IBoundPartReference";
import type { IBoundPartSpace } from "./IBoundPartSpace";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IDroppedExports } from "./IDroppedExports";
import type { IPartFacts } from "./IPartFacts";
import type { IPartLookEntry } from "./IPartLookEntry";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import type { IPartModelSource } from "./IPartModelSource";
import type { IPartOccurrences } from "./IPartOccurrences";
import type { IPartOpeningKey } from "./IPartOpeningKey";
import type { IPartOutline } from "./IPartOutline";
import type { IPartSpaceKey } from "./IPartSpaceKey";
import type { ISlotCheckOutcome } from "./ISlotCheckOutcome";
import { applyPartLookMap } from "./applyPartLookMap";
import { applySpaceSlots } from "./applySpaceSlots";
import { bindPartSpace } from "./bindPartSpace";
import { bindPartTree } from "./bindPartTree";
import { createPartGroupReader } from "./createPartGroupReader";
import { checkPartSlot } from "./checkPartSlot";
import { createSlotExtentCache } from "./createSlotExtentCache";
import { extractPartLookMap } from "./extractPartLookMap";
import { indexPartCourses } from "./indexPartCourses";
import { openingBlockers } from "./openingBlockers";
import { outlinePartModel } from "./outlinePartModel";
import { projectPartStructure } from "./projectPartStructure";
import { readPartFacts } from "./readPartFacts";
import { rebaseCompiledPart } from "./rebaseCompiledPart";
import { registerPartMass } from "./registerPartMass";
import { registerPartRig } from "./registerPartRig";
import { toRelativePartFinding } from "./toRelativePartFinding";
import { visitRestingSolids } from "./visitRestingSolids";

/**
 * Register the queries of part models and of the spaces that place them, once for a session.
 *
 * A model that others refer to is compiled once for all occurrences that give it the same values
 * and the same seed. A seed counts only where the model draws from it.
 */
export function registerPartModelQueries(
  registry: IAutoMovieCompilerRegistry,
): IPartModelQueries {
  type Finding = IAutoMovieModelReader.Finding;
  type Relative = IAutoMovieCompilerRegistry.IRelative<Finding>;

  // Equal shapes and equal drawings share one answer, whichever models hold them.
  const formsQuery = registry.register<
    Parameters<Build>[0],
    NonNullable<ReturnType<Build>["value"]>,
    Finding,
    ReturnType<Build>["value"]
  >({
    name: "partModel.forms",
    frozen: true,
    settled: true,
    // Geometry has already read the operands in the assembly's active context.
    // Keep the full relative rule and physical demand, but never key or retain
    // their derived meshes as inputs. A miss still receives the prepared request.
    key: ({ shape, physical }) => ({ shape, physical }),
    execute: (_context, { input }) => AutoMovieGeometryModel.buildForms(input),
  });
  const drawingQuery = registry.register<
    Parameters<Draw>[0],
    IAutoMovieMesh,
    Finding,
    null
  >({
    name: "partModel.drawing",
    frozen: true,
    settled: true,
    execute: (_context, { input }) => AutoMovieGeometryModel.drawForm(input),
  });

  interface IBoundPartRecord {
    readonly root: IAutoMoviePartUse;
    readonly copies: readonly (readonly [string, IAutoMoviePartUse])[];
    readonly references: readonly (readonly [string, IBoundPartReference])[];
    readonly coursePaths: readonly string[];
    readonly dropped?: IDroppedExports;
  }

  interface AssemblyKey extends IPartModelKey {
    /** Only potential cycles need a path. Ordinary diamonds share their target. */
    readonly ancestors?: readonly string[];
  }

  function childKey(
    target: IPartModelKey,
    reference: IBoundPartReference | undefined,
    owner: string | null,
    scope: IPartModelKey["scope"],
    ancestors: readonly string[] | undefined,
  ): AssemblyKey | null {
    if (owner === null) return target;
    if (target.id === owner && equalValues(target.scope ?? [], scope ?? [])) return null;
    if (!reference?.cyclic) return target;
    const address = JSON.stringify(partKey(target.id, target.scope));
    if (ancestors?.includes(address)) return null;
    return { ...target, ancestors: [...(ancestors ?? []), JSON.stringify(partKey(owner, scope))] };
  }

  // Share bound trees and their choice-omitted exports per `(id, scope, given)` so an N-deep
  // dependency chain or diamond binds each distinct target+inputs once instead of O(N^2).
  const bindQuery = registry.register<
    Omit<IPartModelKey, "reference">,
    IBoundPartRecord,
    Finding,
    IBoundPartRecord | null
  >({
    name: "partModel.bind",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const member = context.member("part-model", input.id, input.scope);
      if (member === undefined) {
        const available: readonly string[] = context
          .index("part-model", input.scope)
          .map((item) => item.id);
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "compiler",
              producer: "partModel.compile",
              kind: "reference",
              severity: "error",
              path: "",
              segments: [],
              sources: [],
              iterations: [],
              value: input.id,
              expected: "A registered part-model declaration",
              reason: `No part-model "${input.id}" is declared in this session.`,
              fix: "Register the part-model via compiler.parts.replace or compiler.add.",
              feasible: { kind: "alternatives", values: available },
            },
          ],
        };
      }
      const rootField = member.field("root");
      if (rootField?.value === undefined || rootField.value === null) {
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "compiler",
              producer: "partModel.compile",
              kind: "missing",
              severity: "error",
              path: "",
              segments: ["root"],
              sources: [],
              iterations: [],
              value: null,
              expected: "A root part use",
              reason: `Part-model "${input.id}" has no root occurrence.`,
              fix: "Provide a root IAutoMoviePartUse on the part-model.",
            },
          ],
        };
      }
      const rootUse = rootField.value as IAutoMoviePartUse;
      if (rootUse.copies !== undefined) return singularUse(["root", "copies"], rootUse.copies.length);
      const { models } = openModels(context, input.scope, input.id, EMPTY_OCCURRENCES);
      const bound: IBoundPartTree = bindPartTree(
        input.id,
        rootUse,
        models,
        input.given,
      );
      if (bound.root.part === undefined || bound.root.part === null)
        return {
          success: false,
          value: null,
          errors: bound.errors,
          ...(bound.warnings.length > 0 && { warnings: bound.warnings }),
        };
      const value: IBoundPartRecord = {
        root: bound.root,
        copies: [...bound.copies],
        references: [...bound.references],
        coursePaths: bound.coursePaths ?? [],
        ...(bound.dropped && { dropped: bound.dropped }),
      };
      const beside = bound.warnings.length > 0 ? { warnings: bound.warnings } : {};
      return bound.errors.length === 0
        ? { success: true, value, ...beside }
        : { success: false, value, errors: bound.errors, ...beside };
    },
  });

  // Project bound trees into structural-only records before assembly (#8822) so
  // editing visual swatches, roughness, opacity, emissive, `paintZones`, or `"coat"`
  // layers backdates `partModel.structure` and skips `partModel.compile` / `partModel.forms`.
  const structureQuery = registry.register<
    Omit<IPartModelKey, "reference">,
    IBoundPartRecord,
    Finding,
    IBoundPartRecord | null
  >({
    name: "partModel.structure",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const boundRes = bindQuery(context, { input });
      if (boundRes.value === null) return boundRes;
      const record: IBoundPartRecord = boundRes.value;
      const value: IBoundPartRecord = {
        root: projectPartStructure(record.root),
        copies: record.copies.map(
          ([path, copyUse]) => [path, projectPartStructure(copyUse)] as const,
        ),
        references: record.references,
        coursePaths: record.coursePaths,
        ...(record.dropped && { dropped: record.dropped }),
      };
      const beside = boundRes.warnings ? { warnings: boundRes.warnings } : {};
      return boundRes.success
        ? { success: true, value, ...beside }
        : { success: false, value, errors: boundRes.errors, ...beside };
    },
  });

  // Structural root projection for `openModels.resolve` so referenced look edits never
  // dirty a parent model's structural assembly (#8822).
  const structureRootQuery = registry.register<
    Pick<IPartModelKey, "id" | "scope">,
    IAutoMoviePartUse | null,
    Finding
  >({
    name: "partModel.structureRoot",
    frozen: true,
    settled: true,
    execute(context, { input: { id, scope } }) {
      const raw = rootOf(context, id, scope);
      return {
        success: true,
        value: raw?.part === undefined || raw.part === null
          ? null
          : projectPartStructure(raw, createPartGroupReader()),
      };
    },
  });

  // Lightweight per-occurrence visual look overlay separated from structural assembly (#8822).
  const lookQuery = registry.register<
    AssemblyKey,
    readonly (readonly [string, IPartLookEntry])[],
    Finding
  >({
    name: "partModel.look",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const { ancestors, ...binding } = input;
      const boundRes = bindQuery(context, { input: binding });
      if (boundRes.value === null) return { success: true, value: [] };
      const record = boundRes.value;
      const copiesMap = new Map<string, IAutoMoviePartUse>(record.copies);
      const refsMap = new Map<string, IBoundPartReference>(record.references);
      const entries = extractPartLookMap(input.id, record.root, copiesMap, (part, path) => {
        const refInfo = refsMap.get(JSON.stringify(path));
        const scope = refInfo ? refInfo.scope : part.scope ?? input.scope;
        const target = childKey({
          ...partKey(part.id, scope),
          ...(refInfo?.given !== undefined && { given: refInfo.given }),
        }, refInfo, input.id, input.scope, ancestors);
        return target ? lookQuery(context, { input: target }).value ?? [] : [];
      });
      return { success: true, value: [...entries.entries()] };
    },
  });

  const compileQuery = registry.register<
    AssemblyKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.compile",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const boundRes = structureQuery(context, {
        input: {
          id: input.id,
          ...(input.scope !== undefined && { scope: input.scope }),
          ...(input.given !== undefined && { given: input.given }),
        },
      });
      if (boundRes.value === null) {
        return {
          success: false,
          value: null,
          errors: boundRes.success ? [] : boundRes.errors,
          ...(boundRes.warnings ? { warnings: boundRes.warnings } : {}),
        };
      }
      const record: IBoundPartRecord = boundRes.value;
      const copiesMap: ReadonlyMap<string, IAutoMoviePartUse> = new Map(record.copies);
      const refsMap: ReadonlyMap<string, IBoundPartReference> = new Map(record.references);
      const lookup = indexPartCourses(record.coursePaths, "binding");
      const { readers, told } = openModels(context, input.scope, input.id, {
        referenceAt: (path) => lookup(refsMap, path),
        copyAt: (path) => lookup(copiesMap, path),
      }, input.ancestors);
      const boundTold: ITold = {
        errors: boundRes.success ? [] : boundRes.errors,
        warnings: boundRes.warnings ?? [],
      };
      return joined(
        AutoMovieGeometryModel.assemblePart({
          id: input.id,
          mass: "omit",
          ...(input.reference && { reference: input.reference }),
          root: record.root,
          ...readers,
        }),
        [boundTold, told],
      );
    },
  });

  // Keep geometry once. Narrow deferred mass work to what each consumer reads:
  // "body" computes only total mass and center of mass (`scene.body`, `dimensions.mass`),
  // and "model" computes per-part masses, moments and model properties without redundant
  // per-link inertia tables (rig making aggregates link inertia directly from parts).
  const finishMass = registerPartMass(registry);
  const bodyMassQuery = registry.register<
    IPartModelKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.bodyMass",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (!compiled.value?.deferredMass) return compiled;
      return { ...compiled, value: finishMass(context, compiled.value, "body") };
    },
  });

  const modelMassQuery = registry.register<
    IPartModelKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.mass",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (!compiled.value?.deferredMass) return compiled;
      return { ...compiled, value: finishMass(context, compiled.value, "model") };
    },
  });

  // Graph vertices include the selected owner. Equal local names under different
  // owners must not close a cycle or inherit one another's draw requirements.
  interface Vertex {
    readonly id: string;
  }
  const factsQuery = registry.register<Vertex, IPartFacts | null, Finding>({
    name: "partModel.facts",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const { id, scope } = JSON.parse(input.id) as IPartModelKey;
      const root: IAutoMoviePartUse | null = rootOf(context, id, scope);
      const enclosing = insidePart(id, scope);
      return {
        success: true,
        value: root?.part === undefined || root.part === null ? null : readPartFacts(root, (part) =>
          JSON.stringify(selectPart(context, part.id, part.scope, enclosing))),
      };
    },
  });
  // A single-reference path can end at an active ancestor. Keep the suffix up
  // to that name. Its result depends only on the path, even after an edit to
  // the ancestor. Only the record that closes the ring owns its membership.
  interface Path {
    readonly id: string;
    readonly next?: Path;
  }
  type Outline = IPartOutline & Pick<IPartFacts, "seeded"> & {
    readonly open?: { readonly target: string; readonly path: Path; readonly reached: boolean };
    readonly ring?: Readonly<Record<string, true>>;
  };
  const outlining = new Set<string>();
  const outlineQuery = registry.register<Vertex, Outline, Finding>({
    name: "partModel.outline",
    frozen: true,
    settled: true,
    execute(context, { input }): { success: true; value: Outline } {
      const facts = factsQuery(context, { input }).value;
      if (!facts) return { success: true, value: { seeded: false, draws: false, cyclic: false } };
      const { seeded } = facts;
      let draws = facts.draws;
      const complete = (): Outline => ({
        seeded,
        ...outlinePartModel(input.id, (id) => id === input.id
          ? facts : factsQuery(context, { input: { ...input, id } }).value),
      });
      outlining.add(input.id);
      try {
        for (const { id, reached } of facts.references) {
          if (outlining.has(id)) {
            if (facts.references.length !== 1) return { success: true, value: complete() };
            if (id === input.id)
              return { success: true, value: { seeded, draws, cyclic: true, ring: { [id]: true } } };
            return { success: true, value: {
              seeded, draws, cyclic: false, open: { target: id, path: { id: input.id }, reached },
            } };
          }
          const child = outlineQuery(context, { input: { ...input, id } }).value;
          if (!child || (child.cyclic && (!child.ring || Object.hasOwn(child.ring, input.id))))
            return { success: true, value: complete() };
          draws ||= reached && !child.seeded && child.draws;
          if (!child.open) continue;
          const { target, path } = child.open;
          if (facts.references.length !== 1 || !outlining.has(target))
            return { success: true, value: complete() };
          if (target === input.id) {
            const ring: Record<string, true> = Object.create(null);
            ring[target] = true;
            for (let one: Path | undefined = path; one; one = one.next) ring[one.id] = true;
            return { success: true, value: { seeded, draws, cyclic: true, ring } };
          }
          return { success: true, value: {
            seeded, draws, cyclic: false,
            open: {
              target, path: { id: input.id, next: path },
              reached: reached && !child.seeded && child.open.reached,
            },
          } };
        }
        return { success: true, value: { seeded, draws, cyclic: false } };
      } finally {
        outlining.delete(input.id);
      }
    },
  });

  const assembleUseStructure = registry.register<
    IAutoMoviePartUse,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.assembleUseStructure",
    frozen: true,
    settled: true,
    execute: (context, { input }) => AutoMovieGeometryModel.assemblePart({
      id: "root",
      mass: "omit",
      root: input,
      formsOf: (input) => formsQuery(context, { input }),
    }),
  });

  // A copy or a registered reference can depend on its occurrence. Only a fully
  // bound tree can share its local geometry across placements and frame edits.
  const assembleUse = registry.register<
    IAutoMoviePartUse,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.assembleUse",
    frozen: true,
    settled: true,
    execute: (context, { input }) => {
      const structural = projectPartStructure(input);
      const assembled = assembleUseStructure(context, { input: structural });
      if (assembled.value === null || structural === input || input.part.type === "leaf")
        return assembled;
      const looks = extractPartLookMap("root", input);
      const nextScene = applyPartLookMap(
        assembled.value.scene,
        looks,
        assembled.value,
      );
      return nextScene === assembled.value.scene
        ? assembled
        : { ...assembled, value: { ...assembled.value, scene: nextScene } };
    },
  });

  function placeLocal(
    context: IAutoMovieCompilerQueryContext,
    root: IAutoMoviePartUse,
    id: string,
  ): ReturnType<typeof AutoMovieGeometryModel.scopePartResult> {
    const placed = AutoMovieGeometryModel.scopePartResult(assembleUse(context, { input: root }), id);
    // Qualification renames a root leaf from the physical part table. Its
    // material bindings must therefore be applied to the newly named parts.
    if (!placed?.value || root.part.type !== "leaf") return placed;
    const scene = applyPartLookMap(placed.value.scene, extractPartLookMap(id, root), placed.value);
    return scene === placed.value.scene ? placed : { ...placed, value: { ...placed.value, scene } };
  }

  const spaceQuery = registry.register<
    IPartSpaceKey,
    IAutoMovieGeometryPartSpaceCompiled,
    Finding,
    IAutoMovieGeometryPartSpaceCompiled | null
  >({
    name: "partModel.space",
    frozen: true,
    settled: true,
    execute(context, { input: { space, replaced } }) {
      const { models, readers, told } = openModels(context, undefined, null, {
        referenceAt: (path) => bound.referenceAt(path),
        copyAt: (path) => bound.copyAt(path),
      });
      const bound: IBoundPartSpace = bindPartSpace(space, models);
      const mounts = new Map<string, ISlotCheckOutcome>();
      const measureExtent = createSlotExtentCache();
      const resolved = AutoMovieGeometryModel.resolvePartSpace({
        space: bound.space,
        mass: "omit",
        ...readers,
        resolveCompiled: (id, [, ...inside], path) =>
          readers.resolveCompiled(id, [JSON.stringify(path), ...inside]),
        resolveCopy: ([, ...inside], path) =>
          readers.resolveCopy([JSON.stringify(path), ...inside]),
        assembleUse(declared, path) {
          // Binding already reported the missing source at this occurrence.
          if (declared.part === undefined || declared.part === null)
            return { success: false, value: null, errors: [] };
          const key = JSON.stringify(path);
          // A keyed placement supplies its own draw, scale and slot bindings.
          const root = bound.copyAt([key]) ?? declared;
          if (root.part === undefined || root.part === null)
            return { success: false, value: null, errors: [] };
          const slot = root.slot;
          const align = slot?.demand?.mount !== undefined || slot?.names !== undefined;
          const independent = bound.independent(path);
          if (!independent && !align) return undefined;
          const id = path.join("/");
          const local = independent
            ? placeLocal(context, root, id)
            : undefined;
          if (!slot || !align) return local;
          // Geometry resolves child ports, stations and riding anchors while placing
          // the assembly. Present its ports and solids in the receiving frame now.
          const made = local ?? AutoMovieGeometryModel.assemblePart({
            id, root, mass: "omit", ...readers,
            resolveCompiled: (name, [, ...inside]) => readers.resolveCompiled(name, [key, ...inside]),
            resolveCopy: ([, ...inside]) => readers.resolveCopy([key, ...inside]),
          });
          if (made.value === null) return made;
          // The rotation relative to the receiver is known only after placement.
          const { maxSize: _maxSize, ...requirements } = slot.demand ?? {};
          const outcome = checkPartSlot(
            made.value, { ...slot, demand: requirements }, { x: 0, y: 0, z: 0, w: 1 }, [], measureExtent,
          );
          mounts.set(key, outcome);
          const value = outcome.mountPort
            ? rebaseCompiledPart(outcome.compiled, outcome.mountPort)
            : outcome.compiled;
          return { ...made, value };
        },
        scaleOf: (path) => bound.scaleAt(path),
        replacedPaths: replaced,
      });
      if (resolved.value === null) return joined(resolved, [bound, told]);
      const slotted = applySpaceSlots(bound.space, resolved.value, measureExtent, mounts, bound.copyAt);
      const nextResolved = slotted.compiled === resolved.value
        ? resolved
        : { ...resolved, value: slotted.compiled };
      return joined(nextResolved, [bound, told, { errors: slotted.errors, warnings: [] }]);
    },
  });

  // Place each resting occurrence's solids once per compiled space across all openings and states.
  const spaceSolidsQuery = registry.register<
    IAutoMovieGeometryPartSpaceCompiled,
    readonly IAutoMoviePhysicalShape[],
    Finding,
    readonly IAutoMoviePhysicalShape[] | null
  >({
    name: "partModel.spaceSolids",
    frozen: true,
    settled: true,
    execute(_context, { input: compiled }) {
      const solids: IAutoMoviePhysicalShape[] = [];
      visitRestingSolids(compiled, (_path, shapes) => {
        for (const shape of shapes) solids.push(shape);
      });
      return { success: true, value: solids };
    },
  });

  const prepared = openingBlockers(registry);
  // Filter placed space solids once per opening by its wall-frame XY passage extent.
  const openingBlockersQuery = registry.register<
    IPartOpeningKey,
    readonly IAutoMoviePhysicalShape[],
    Finding,
    readonly IAutoMoviePhysicalShape[] | null
  >({
    name: "partModel.openingBlockers",
    frozen: true,
    settled: true,
    execute(context, { input: { compiled, path } }) {
      const key: string = JSON.stringify(path);
      if (!Object.hasOwn(compiled.openingsByPath, key))
        return { success: true, value: [] };
      const placed = spaceSolidsQuery(context, { input: compiled });
      if (!placed.success || placed.value === null) return placed;
      return {
        success: true,
        value: prepared.select(context, compiled.openingsByPath[key]!, placed.value),
      };
    },
  });

  function rootOf(
    context: IAutoMovieCompilerQueryContext,
    id: string,
    scope: IPartModelKey["scope"],
  ): IAutoMoviePartUse | null {
    return (context.member("part-model", id, scope)?.field("root")?.value ??
      null) as IAutoMoviePartUse | null;
  }

  /**
   * Read the models that a tree or a space refers to: as they are declared, and compiled under
   * what an occurrence gives to them. Bind findings at each authored occurrence.
   *
   * @param own Id of the model that is being compiled. A reference to it is left to the
   *   assembler, which tells the cycle.
   */
  function openModels(
    context: IAutoMovieCompilerQueryContext,
    scope: IPartModelKey["scope"],
    own: string | null,
    occurrences: IPartOccurrences,
    ancestors?: readonly string[],
  ): {
    readonly models: IPartModelSource;
    readonly readers: Required<
      Pick<
        IAutoMovieGeometryPartInput,
        "resolve" | "resolveCompiled" | "resolveCopy" | "formsOf"
      >
    >;
    readonly told: ITold;
  } {
    const errors: Relative[] = [];
    const warnings: Relative[] = [];
    type Looks = readonly (readonly [string, IPartLookEntry])[];
    const colored = new Map<IAutoMovieGeometryPartCompiled, Map<Looks, IAutoMovieGeometryPartCompiled>>();
    const enclosing = own === null ? scope : insidePart(own, scope);
    // Geometry asks for a raw root after resolving the occurrence. Bound uses
    // already carry inherited detail. Only a cycle requires a raw traversal.
    let raw: IPartModelKey | undefined;
    // A tree names one model at many places, and each of them asks.
    const roots: Map<string, IAutoMoviePartUse | null> = new Map();
    const outlines: Map<string, IPartOutline> = new Map();
    const resolve: IPartModelSource["resolve"] = (id, owners) => {
      const input = partKey(id, owners);
      const key = JSON.stringify(input);
      let root: IAutoMoviePartUse | null | undefined = roots.get(key);
      if (root === undefined) {
        root = structureRootQuery(context, { input }).value;
        roots.set(key, root);
      }
      return root;
    };
    return {
      told: { errors, warnings },
      models: {
        select: (id, explicit) => selectPart(context, id, explicit, enclosing),
        resolve,
        outline: (name, owners) => {
          const id = JSON.stringify(partKey(name, owners));
          let outline: IPartOutline | undefined = outlines.get(id);
          if (outline === undefined) {
            // Reading the declarations finds nothing wrong, so an answer without a value is none.
            const answer = outlineQuery(context, { input: { id } }).value;
            if (answer?.open) {
              // A previously interior member can become an independent entry.
              const anchor = outlineQuery(context, { input: { id: answer.open.target } }).value;
              outline = anchor?.ring && Object.hasOwn(anchor.ring, id)
                ? { cyclic: true, draws: answer.draws || (answer.open.reached && !anchor.seeded && anchor.draws) }
                : outlinePartModel(id, (next) => factsQuery(context, { input: { id: next } }).value);
            } else outline = answer ?? { cyclic: false, draws: false };
            outlines.set(id, outline);
          }
          return outline;
        },
        dropped: (id, given, owners) =>
          bindQuery(context, {
            input: { ...partKey(id, owners), ...(given !== undefined && { given }) },
          }).value?.dropped,
      },
      readers: {
        resolve: (id) => raw?.id === id ? rootOf(context, id, raw.scope) : null,
        formsOf: (input) => formsQuery(context, { input }),
        resolveCopy: (path) => occurrences.copyAt(path) ?? null,
        resolveCompiled: (id, path) => {
          const reference = occurrences.referenceAt(path);
          const { at = [], given } = reference ?? {};
          const owners = reference ? reference.scope : scope;
          const key = childKey({
            ...partKey(id, owners), ...(given && { given }),
          }, reference, own, scope, ancestors);
          if (key === null) {
            // Do not recursively enter the session record being assembled.
            // Geometry diagnoses the cycle on its active reference path.
            raw = partKey(id, owners);
            return null;
          }
          if (!reference && raw) {
            raw = selectPart(context, id, undefined, insidePart(raw.id, raw.scope));
            return null;
          }
          raw = undefined;
          if (context.member("part-model", id, owners) === undefined) return null;
          const made = compileQuery(context, {
            input: { ...key, ...(own !== null && { reference: true }) },
          });
          if (!made.success || made.warnings?.length) {
            const from = (finding: Relative): Relative => {
              if (at.length === 0) return finding;
              const via: IAutoMovieCompilerRegistry.IHop[] = [];
              for (const iteration of reference?.iterations ?? [])
                via.push({ segments: [], iteration });
              via.push({ segments: at }, ...(finding.via ?? []));
              return { ...finding, via };
            };
            if (!made.success) errors.push(...made.errors.map(from));
            if (made.warnings) warnings.push(...made.warnings.map(from));
          }
          if (own !== null || made.value === null) return made.value;
          // Distinct declarations may share structural tables and differ in paint.
          const refLook = lookQuery(context, { input: key }).value;
          if (!refLook) return made.value;
          let finishes = colored.get(made.value);
          const previous = finishes?.get(refLook);
          if (previous) return previous;
          const scene = applyPartLookMap(
            made.value.scene,
            new Map<string, IPartLookEntry>(refLook),
            made.value,
          );
          const result = scene === made.value.scene ? made.value : { ...made.value, scene };
          if (!finishes) colored.set(made.value, finishes = new Map());
          finishes.set(refLook, result);
          return result;
        },
      },
    };
  }

  /** Give an answer of geometry together with what was told before it, preserving order without duplicating identical findings. */
  function joined<Value>(
    made: IAutoMovieResult<
      Value,
      IAutoMovieCompilerFinding<Finding>,
      Value | null
    >,
    before: readonly ITold[],
  ): IAutoMovieResult<Value, Relative, Value | null> {
    const dedupe = (list: readonly Relative[]): Relative[] => {
      const seen = new Map<string, Relative[]>();
      const out: Relative[] = [];
      for (const one of list) {
        const key = JSON.stringify([one.kind, one.producer, one.via, one.segments, one.reason]);
        const prior = seen.get(key);
        if (prior?.some((other) => equalValues(other, one))) continue;
        if (prior) prior.push(one);
        else seen.set(key, [one]);
        out.push(one);
      }
      return out;
    };
    const errors: Relative[] = dedupe([
      ...before.flatMap((one) => one.errors),
      ...(made.success ? [] : made.errors.map(toRelativePartFinding)),
    ]);
    const warnings: Relative[] = dedupe([
      ...before.flatMap((one) => one.warnings),
      ...(made.warnings ?? []).map(toRelativePartFinding),
    ]);
    const beside = warnings.length === 0 ? {} : { warnings };
    return errors.length === 0 && made.value !== null
      ? { success: true, value: made.value, ...beside }
      : { success: false, value: made.value, errors, ...beside };
  }

  // Clearance and display use the same replacement meshes and seam decisions.
  // Neither the surface nor its admission depends on the scene's aggregate body.
  const surfaceQuery = registry.register<
    IPartModelKey,
    NonNullable<ReturnType<IPartModelQueries["drawing"]>["value"]>,
    Finding,
    ReturnType<IPartModelQueries["drawing"]>["value"]
  >({
    name: "partModel.surface",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const failedPriorDraw: boolean =
        !compiled.success &&
        compiled.errors.some(
          (err) => err.producer === "model.draw" || err.producer === "partModel.bind",
        );
      const realized = AutoMovieGeometryModel.realizePartAppearance(
        compiled.value,
        {
          drawingOf: (form) => drawingQuery(context, { input: form }),
          ...(failedPriorDraw ? { allowEmpty: true } : {}),
        },
      );
      const { scene, joints, fixedParts, model } = compiled.value;
      const value = { scene: realized.value ?? scene, joints, fixedParts, lines: model.spans };
      const errors: Relative[] = [
        ...(compiled.success ? [] : compiled.errors),
        ...(realized.success ? [] : realized.errors.map(toRelativePartFinding)),
      ];
      const warnings: Relative[] = [
        ...(compiled.warnings ?? []),
        ...(realized.warnings ? realized.warnings.map(toRelativePartFinding) : []),
      ];
      const beside = warnings.length > 0 ? { warnings } : {};
      return errors.length === 0 && realized.value !== null
        ? { success: true, value, ...beside }
        : { success: false, value, errors, ...beside };
    },
  });

  const appearanceQuery = registry.register<
    IPartModelKey,
    IAutoMovieModel,
    Finding,
    IAutoMovieModel | null
  >({
    name: "partModel.appearance",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const drawing = surfaceQuery(context, { input });
      if (drawing.value === null)
        return { success: false, value: null, errors: drawing.success ? [] : drawing.errors,
          ...(drawing.warnings && { warnings: drawing.warnings }) };
      // Both branches read the same assembly. Its findings already accompany the surface.
      const compiled = bodyMassQuery(context, { input }).value!;
      const { scene } = drawing.value;
      const body = compiled.scene.body;
      const looks = lookQuery(context, { input }).value;
      const value = applyPartLookMap(
        body === scene.body ? scene : { ...scene, body },
        new Map<string, IPartLookEntry>(looks),
        compiled,
      );
      return { ...drawing, value };
    },
  });

  // The declarations own the findings. Only the shape, placement and fill channels determine the mass rows.
  const measureFills = registry.register<
    Parameters<typeof AutoMovieGeometryModel.measurePartFills>[0],
    IAutoMovieModelProducts["fills"],
    Finding,
    IAutoMovieModelProducts["fills"] | null
  >({
    name: "partModel.measureFills",
    frozen: true,
    settled: true,
    execute: (_context, { input }) => AutoMovieGeometryModel.measurePartFills(input),
  });
  const fillsQuery = registry.register<
    IPartModelKey,
    IAutoMovieModelProducts["fills"],
    Finding,
    IAutoMovieModelProducts["fills"] | null
  >({
    name: "partModel.fills",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const { parts, outputs } = compiled.value.scene;
      if (!outputs?.some(({ to }) => to.type === "fill" && (to.mass !== undefined || to.density !== undefined)))
        return { ...compiled, value: [] };
      const measured = measureFills(context, { input: { scene: {
        parts: parts.map(({ id, geometry, transform }) => ({ id, geometry: restGeometry(geometry), transform })),
        outputs,
      } } });
      const errors: Relative[] = [
        ...(compiled.success ? [] : compiled.errors),
        ...(measured.success ? [] : measured.errors),
      ];
      const warnings: Relative[] = [
        ...(compiled.warnings ?? []),
        ...(measured.warnings ?? []),
      ];
      const beside = warnings.length > 0 ? { warnings } : {};
      if (errors.length === 0 && measured.value !== null)
        return { success: true, value: measured.value, ...beside };
      return {
        success: false,
        value: measured.value ?? [],
        errors,
        ...beside,
      };
    },
  });

  const measureExtent = registry.register<
    Parameters<typeof AutoMovieGeometryModel.restExtent>[0],
    IAutoMovieModelProducts.IExtent,
    never,
    never
  >({
    name: "partModel.measureExtent",
    frozen: true,
    settled: true,
    execute: (_context, { input }) => ({
      success: true,
      value: AutoMovieGeometryModel.restExtent(input),
    }),
  });
  const restExtentQuery = registry.register<
    IPartModelKey,
    IAutoMovieModelProducts.IExtent | null,
    Finding,
    IAutoMovieModelProducts.IExtent | null
  >({
    name: "partModel.restExtent",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const extent: IAutoMovieModelProducts.IExtent | null =
        compiled.value.scene.parts.length > 0
          ? measureExtent(context, {
              input: compiled.value.scene.parts.map(({ geometry, transform }) => ({
                geometry: restGeometry(geometry), transform,
              })),
            }).value
          : null;
      return compiled.success
        ? {
            success: true,
            value: extent,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          }
        : {
            success: false,
            value: extent,
            errors: compiled.errors,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          };
    },
  });

  const sitesQuery = registry.register<
    IPartModelKey,
    readonly IAutoMovieSite[],
    Finding,
    readonly IAutoMovieSite[] | null
  >({
    name: "partModel.sites",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const { sites, model } = compiled.value;
      const projected: readonly IAutoMovieSite[] = model.affordances.map((affordance) => {
        const { link, frame } = sites[affordance.id]!;
        return { id: affordance.id, link, affordance: { ...affordance, frame } };
      });
      return compiled.success
        ? {
            success: true,
            value: projected,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          }
        : {
            success: false,
            value: projected,
            errors: compiled.errors,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          };
    },
  });

  const freedomsQuery = registry.register<
    IPartModelKey,
    IAutoMovieModelProducts["freedoms"],
    Finding,
    IAutoMovieModelProducts["freedoms"] | null
  >({
    name: "partModel.freedoms",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const freedoms = AutoMovieGeometryModel.partFreedoms(compiled.value);
      return compiled.success
        ? {
            success: true,
            value: freedoms,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          }
        : {
            success: false,
            value: freedoms,
            errors: compiled.errors,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          };
    },
  });

  interface IPartUseKey {
    readonly id: string;
    readonly use: IAutoMoviePartUse;
    readonly scope?: readonly IAutoMovieCompilerOwner[];
    readonly seed?: number;
  }

  const partUseQuery = registry.register<
    IPartUseKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.partUse",
    frozen: true,
    settled: true,
    execute(context, { input: { id, use, scope, seed } }) {
      if (use.copies !== undefined) return singularUse(["copies"], use.copies.length);
      const hasNoOverrides: boolean =
        use.when === undefined &&
        use.detail === undefined &&
        use.seed === undefined &&
        use.values === undefined &&
        use.choices === undefined &&
        use.draw === undefined &&
        use.bindings === undefined &&
        use.course === undefined &&
        use.mirror === undefined &&
        use.share === undefined &&
        use.scale === undefined &&
        use.slot === undefined;
      if (use.part?.type === "reference" && hasNoOverrides && seed === undefined) {
        const refPartId: string = use.part.id;
        const refScope = selectPart(context, refPartId, use.part.scope, scope).scope;
        const compiled = compileQuery(context, {
          input: {
            id: refPartId,
            ...(refScope !== undefined && { scope: refScope }),
          },
        });
        const scoped = AutoMovieGeometryModel.scopePartResult(compiled, id);
        if (scoped !== undefined) {
          const applyRefLook = (
            target: IAutoMovieGeometryPartCompiled,
          ): IAutoMovieGeometryPartCompiled => {
            const refLook =
              lookQuery(context, {
                input: {
                  id: refPartId,
                  ...(refScope !== undefined && { scope: refScope }),
                },
              }).value ?? [];
            const rekeyed = new Map<string, IPartLookEntry>();
            for (const [k, v] of refLook) {
              const segs = JSON.parse(k) as readonly string[];
              rekeyed.set(JSON.stringify([id, ...segs.slice(1)]), v);
            }
            const colored = applyPartLookMap(target.scene, rekeyed, target);
            return colored === target.scene ? target : { ...target, scene: colored };
          };
          return scoped.success
            ? {
                success: true,
                value: applyRefLook(scoped.value),
                ...(scoped.warnings
                  ? { warnings: scoped.warnings.map(toRelativePartFinding) }
                  : {}),
              }
            : {
                success: false,
                value: scoped.value !== null ? applyRefLook(scoped.value) : null,
                errors: scoped.errors.map(toRelativePartFinding),
                ...(scoped.warnings
                  ? { warnings: scoped.warnings.map(toRelativePartFinding) }
                  : {}),
              };
        }
      }
      const given = seed !== undefined ? { values: {}, units: {}, seed } : undefined;
      const occurrences: IPartOccurrences = {
        copyAt: (path) => bound.copyAt(path),
        referenceAt: (path) => bound.referenceAt(path),
      };
      const { models, readers, told } = openModels(context, scope, null, occurrences);
      const bound: IBoundPartTree = bindPartTree(id, use, models, given);
      if (bound.root.part === undefined || bound.root.part === null)
        return joined<IAutoMovieGeometryPartCompiled>(
          { success: false, value: null, errors: [] },
          [bound, told],
        );
      const local = bound.copies.size === 0 && bound.references.size === 0
        ? placeLocal(context, bound.root, id)
        : undefined;
      const assembledWithLook = local ?? assembleAtOccurrence();
      function assembleAtOccurrence(): ReturnType<typeof AutoMovieGeometryModel.assemblePart> {
        const assembled = AutoMovieGeometryModel.assemblePart({
          id, mass: "omit", root: projectPartStructure(bound.root), ...readers,
        });
        if (assembled.value === null) return assembled;
        const scene = applyPartLookMap(
          assembled.value.scene,
          extractPartLookMap(id, bound.root, bound.copies),
          assembled.value,
        );
        return scene === assembled.value.scene
          ? assembled
          : { ...assembled, value: { ...assembled.value, scene } };
      }
      if (assembledWithLook.value === null || bound.root.slot === undefined)
        return joined(assembledWithLook, [bound, told]);
      const outcome = checkPartSlot(
        assembledWithLook.value,
        bound.root.slot,
        { x: 0, y: 0, z: 0, w: 1 },
        [],
        createSlotExtentCache(),
      );
      const mounted =
        outcome.mountPort !== undefined
          ? rebaseCompiledPart(outcome.compiled, outcome.mountPort)
          : outcome.compiled;
      const next = mounted === assembledWithLook.value
        ? assembledWithLook
        : { ...assembledWithLook, value: mounted };
      return joined(next, [bound, told, { errors: outcome.errors, warnings: [] }]);
    },
  });

  return {
    rig: registerPartRig(registry),
    compile: (context, key, mass) => {
      switch (mass) {
        case "omit":
          return compileQuery(context, { input: key });
        case "body":
          return bodyMassQuery(context, { input: key });
        case "model":
        case undefined:
          return modelMassQuery(context, { input: key });
      }
    },
    drawing: (context, key) => surfaceQuery(context, { input: key }),
    appearance: (context, key) => appearanceQuery(context, { input: key }),
    fills: (context, key) => fillsQuery(context, { input: key }),
    restExtent: (context, key) => restExtentQuery(context, { input: key }),
    sites: (context, key) => sitesQuery(context, { input: key }),
    freedoms: (context, key) => freedomsQuery(context, { input: key }),
    space: (context, key) => spaceQuery(context, { input: key }),
    partUse: (context, key) => partUseQuery(context, { input: key }),
    openingBlockers: (context, key) => openingBlockersQuery(context, { input: key }),
    preparePassage: prepared.prepare,
  };
}

const EMPTY_OCCURRENCES: IPartOccurrences = {
  copyAt: () => undefined,
  referenceAt: () => undefined,
};

/** An explicit path is exact. Otherwise each missed inner declaration is a dependency. */
function selectPart(
  context: IAutoMovieCompilerQueryContext,
  id: string,
  explicit: IPartModelKey["scope"],
  enclosing: IPartModelKey["scope"],
): IPartModelKey {
  if (explicit !== undefined) return partKey(id, explicit);
  let scope = enclosing;
  while (scope?.length && !context.member("part-model", id, scope))
    scope = scope.slice(0, -1);
  return partKey(id, scope);
}

function partKey(id: string, scope: IPartModelKey["scope"]): IPartModelKey {
  return scope?.length ? { id, scope: scope.map(({ type, id }) => ({ type, id })) } : { id };
}

function insidePart(id: string, scope: IPartModelKey["scope"]): readonly IAutoMovieCompilerOwner[] {
  return [...(scope ?? []), { type: "part-model", id }];
}

/** At rest, both the volume and the extent read the triangles before any morph or skinning. */
function restGeometry(geometry: IAutoMovieGeometry): IAutoMovieGeometry {
  if (geometry.type !== "mesh") return geometry;
  const { positions, indices } = geometry.mesh;
  return { type: "mesh", mesh: { positions, indices, normals: null, uvs: null, skin: null } };
}

type Build = typeof AutoMovieGeometryModel.buildForms;
type Draw = typeof AutoMovieGeometryModel.drawForm;

/** Findings that go along with an answer. */
interface ITold {
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}

/** Multiplicity belongs to the enclosing placement, before this singular lookup. */
function singularUse(segments: readonly string[], count: number) {
  const error: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> = {
    domain: "compiler",
    producer: "partModel.compile",
    kind: "unsupported",
    severity: "error",
    path: "",
    segments,
    sources: [],
    iterations: [],
    value: count,
    expected: "One part use without a copies list",
    reason: "A single model cannot stand for a list of keyed copies.",
    fix: "Place the copies in a space or remove the list from this use.",
  };
  return { success: false, value: null, errors: [error] } as const;
}
