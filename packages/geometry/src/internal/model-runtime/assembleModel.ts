import type {
  AutoMovieModelMaterial,
  IAutoMovieBody,
  IAutoMovieBodyContact,
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelFriction,
  IAutoMovieModelLight,
  IAutoMovieModelLine,
  IAutoMovieModelOutput,
  IAutoMovieModelOutputFill,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieModelShape,
  IAutoMovieModelSubstance,
  IAutoMovieModelYield,
  IAutoMovieMotionBranch,
  IAutoMoviePhysicalShape,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { siteSurface } from "../affordance-admission/siteSurface";
import { familyFinding } from "../family/familyFinding";
import type { IModelForm } from "../model-form/IModelForm";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import { lineForm } from "../model-lines/lineForm";
import { resolveLine } from "../model-lines/resolveLine";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { materialId } from "../physical-material/materialId";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse, rotateVector } from "../rotation/quaternion";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import * as vector3 from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import type { INestedRig } from "./INestedRig";
import type { INestedSkinRig } from "./INestedSkinRig";
import { LeftOut } from "./LeftOut";
import type { ModelIssues } from "./ModelIssues";
import { applyModelDrawings } from "./applyModelDrawings";
import { bendIndex } from "./bendIndex";
import { checkModelLooks } from "./checkModelLooks";
import { checkModelMaterials } from "./checkModelMaterials";
import { checkPartContacts } from "./checkPartContacts";
import { checkStream } from "./checkStream";
import { contactFitDepth } from "./contactFitDepth";
import { invertFrame } from "./invertFrame";
import { isCordMatter } from "./isCordMatter";
import { mergeSkinRigs } from "./mergeSkinRigs";
import { mirrorDrawings } from "./mirrorDrawings";
import { mirrorPlace } from "./mirrorPlace";
import { modelAssetNames } from "./modelAssetNames";
import { modelDrag } from "./modelDrag";
import { modelEntity } from "./modelEntity";
import { modelFormings } from "./modelFormings";
import { modelFragments } from "./modelFragments";
import { modelFriction } from "./modelFriction";
import { modelJoints } from "./modelJoints";
import { modelMass } from "./modelMass";
import { modelMaterial } from "./modelMaterial";
import { modelOutcome } from "./modelOutcome";
import { modelPartName } from "./modelPartName";
import { modelRestitution } from "./modelRestitution";
import { modelSite } from "./modelSite";
import { placeAssembly } from "./placeAssembly";
import { placeLight } from "./placeLight";
import { placeModel } from "./placeModel";
import type { prepareFillRoom } from "./prepareFillRoom";
import { resolveFillOutput } from "./resolveFillOutput";
import { siteAperture } from "./siteAperture";
import { transformSkinRig } from "./transformSkinRig";
import { unweighedParts } from "./unweighedParts";
import { validateAssembledRig } from "./validateAssembledRig";

/**
 * Build the tables of a model from its bound declaration. Each statement that cannot be
 * followed is told once at its place in `issues`, and the record holds everything else.
 */
export function assembleModel(
  source: IModelInput,
  build: (
    shape: IAutoMovieModelShape,
    physical: boolean,
    index: number,
  ) => readonly IModelForm[],
  issues: ModelIssues,
  surface?: Parameters<typeof applyModelDrawings>[5]["surface"],
): IModelRecord {
  const layout: ReturnType<typeof placeModel> = placeModel(
    source,
    build,
    issues,
  );
  const input = layout.input;
  if (input.partBindings !== undefined && input.parts.length === 0)
    issues.tell(
      "model.assembly",
      "range",
      ["parts"],
      "A model needs at least one part.",
      null,
    );
  const assets = modelAssetNames(input, issues);
  const { materials, images } = assets;
  const used: Set<string> = new Set(layout.placed.keys());
  /** The first line of each name that no part has. */
  const lines: Set<IAutoMovieModelLine> = new Set();
  for (const line of input.lines) {
    if (line.id && !used.has(line.id)) {
      used.add(line.id);
      lines.add(line);
    } else issues.tell("model.line", "duplicate", [...layout.path(line), "id"], "A line needs its own part id.", line.id);
  }
  const pieces: IModelPiece[] = [];
  const features: IAutoMovieModelProducts.IFeature[] = [];
  const cells: Map<string, IAutoMovieCompiledModel.ICell> = new Map();
  const solids: Map<string, IAutoMoviePhysicalShape[]> = new Map();
  const surfaces: Map<string, string> = new Map();
  const substances: Map<string, IAutoMovieModelSubstance> = new Map();
  const frictions: Map<string, readonly IAutoMovieModelFriction[]> = new Map();
  const yields: Map<string, IAutoMovieModelYield> = new Map();
  const physics = input.physics;
  const touches = checkPartContacts(input, issues);
  const made = checkModelMaterials(input, substances, issues);
  checkModelLooks(input, made, issues);
  const outcome: IAutoMovieBodyContact | null = modelOutcome(
    physics?.outcome,
    input.fragments.length > 0,
    ["physics", "outcome"],
    ["fragments"],
    issues,
  );
  const names = new Set(
    [...input.joints, ...input.sites].map((entry) => entry.id),
  );
  const lightIds: Set<string> = new Set();
  const lights: IAutoMovieModel.ILight[] = [];
  const outputs: IAutoMovieModelOutput[] = [];
  const fits: IAutoMovieModelFit[] = [];
  /** The first light of each name. */
  const lamps: readonly IAutoMovieModelLight[] = (input.lights ?? []).filter((
    light,
  ) => {
    const first: boolean = !lightIds.has(light.id);
    lightIds.add(light.id);
    if (!first)
      issues.tell("model.light", "duplicate", [...layout.path(light), "id"], "Two lights have this name.", light.id);
    return first;
  });
  const fillTargets: ReadonlySet<string> = new Set(
    (input.outputs ?? []).flatMap(({ to }) =>
      to.type === "fill" ? [to.part] : [],
    ),
  );
  const mounts: ReturnType<typeof placeAssembly>[] = [];
  const skinRigs: INestedSkinRig[] = [];
  for (const [name, placement] of layout.placed) {
    const { element, wall, frame, nested, bend, binding, moved } = placement;
    const rawForms = bend?.forms ?? placement.forms;
    const forms =
      fillTargets.has(name) && element.drawn && rawForms.length > 1
        ? [drawnForm(formsMesh(rawForms))]
        : rawForms;
    if (nested) {
      mounts.push(
        placeAssembly(
          placement,
          nested,
          {
            ...assets,
            used,
            names,
            pieces,
            features,
            cells,
            solids,
            surfaces,
            substances,
            frictions,
            yields,
            physical: !!physics,
            lightIds,
            lights,
            outputs,
            fits,
            skinRigs,
          },
          issues,
          layout.partPath(name),
        ),
      );
      continue;
    }
    const surface: AutoMovieModelMaterial | undefined = element.surface ??
      physics?.material;
    let material: string | null;
    if (binding?.unmaterialized) {
      material = null;
    } else if (
      binding !== undefined &&
      element.material !== undefined &&
      !assets.stated.has(element.material)
    ) {
      issues.tell(
        "model.assembly",
        "reference",
        [...layout.partPath(name), "material"],
        `Missing material ${element.material}`,
        element.material,
      );
      material = null;
    } else {
      material = modelMaterial(
        element,
        materials,
        assets,
        issues,
        layout.partPath(name),
        made(surface)?.appearance,
      );
    }
    const friction = touches.frictions.get(name);
    const give = touches.yields.get(name);
    for (const [index, form] of forms.entries()) {
      let id: string = name;
      if (forms.length > 1) {
        id = JSON.stringify([name, index]);
        while (used.has(id)) id = "#" + id;
        used.add(id);
      }
      // `compose` keeps the scale of the form alone, and a supplied part states one of its own.
      const worldTransform: IAutoMovieTransform = {
        ...compose(frame, form.frame),
        scale: {
          x: frame.scale.x * form.frame.scale.x,
          y: frame.scale.y * form.frame.scale.y,
          z: frame.scale.z * form.frame.scale.z,
        },
      };
      const keepNullTransform: boolean =
        binding !== undefined &&
        !moved &&
        binding.transform === null &&
        isIdentityTransform(form.frame);
      const part: IAutoMovieModelPart = {
        id,
        name: binding !== undefined && binding.name !== undefined ? binding.name : name,
        geometry: form.geometry,
        transform: keepNullTransform ? null : worldTransform,
        material,
        attachedBone: binding?.attachedBone ?? null,
      };
      pieces.push({
        element,
        ...(wall !== undefined && { wall }),
        part,
        frame: worldTransform,
        form,
      });
      if (physics && !element.drawn && form.solid) {
        if (form.cell) cells.set(id, form.cell);
        solids.set(id, [
          {
            ...form.solid,
            id,
            material: materialId(surface ?? physics.material),
            transform: {
              position: worldTransform.translation,
              rotation: worldTransform.rotation,
            },
          },
        ]);
      }
      if (surface !== undefined) surfaces.set(id, materialId(surface));
      if (friction) frictions.set(id, friction);
      if (give) yields.set(id, give);
      const feature: IAutoMovieModelProducts.IFeature = {
        partId: id,
        frame: worldTransform,
        cells: cells.has(id) ? [index] : [],
        source: forms.length > 1 || bend || element.shape.type === "strap" || element.shape.type === "drape"
          ? { path: [name], feature: index }
          : { path: [name] },
      };
      features.push(feature);
      for (
        const key of
        Object.keys(element.features ?? {}).sort(compareCodeUnits)
      )
        if (element.features![key] === index)
          features.push({ ...feature, source: { path: [name], feature: key } });
    }
  }
  /** The pieces of one source path, all of them and by feature. */
  type Source = { group: IModelPiece[]; features: Map<string | number, IModelPiece> };
  const byPath: IPathTree<string, Source> = { next: new Map() };
  if (
    input.sites.length ||
    input.lines.length ||
    input.lights?.length ||
    input.drawings?.length
  ) {
    const byId = new Map(pieces.map((piece) => [piece.part.id, piece]));
    for (const { source, partId } of features) {
      const piece = byId.get(partId)!;
      const node = pathNode(byPath, source.path);
      node.value ??= { group: [], features: new Map() };
      const found: Source = node.value;

      if (typeof source.feature !== "string") found.group.push(piece);
      if (source.feature !== undefined)
        found.features.set(source.feature, piece);
    }
  }
  const assembly = modelJoints(input, layout, pieces, issues);
  for (const joint of assembly.joints) names.add(joint.id);
  const { joints, affordances, owners, riders, frames, left } = assembly;
  const contacts: IAutoMovieModelProducts.IContact[] = [];
  const nested: INestedRig[] = mounts.flatMap(
    (mount) => mount(assembly, contacts) ?? [],
  );
  const ownSkinRig: IAutoMovieSkinRig | null = input.skinRig
    ? (layout.rootTransform
        ? transformSkinRig(input.skinRig, layout.rootTransform)
        : input.skinRig)
    : null;
  const allocateRigName = (base: string): string => {
    let candidate: string = base;
    while (names.has(candidate)) candidate = "#" + candidate;
    names.add(candidate);
    return candidate;
  };
  const sceneRig: IAutoMovieSkinRig | null = mergeSkinRigs(
    input.id,
    ownSkinRig,
    skinRigs,
    allocateRigName,
  );
  const rigLinkIds: ReadonlySet<string> = new Set(
    sceneRig?.rig.links.map(({ id }) => id) ?? [],
  );
  const rigChannelIds: ReadonlySet<string> | undefined = sceneRig
    ? new Set([
        ...(sceneRig.rig.channels ?? []).map(({ id }) => id),
        ...(sceneRig.rig.joints ?? []).map(({ id }) => id),
        ...(sceneRig.rig.shares ?? []).map(({ id }) => id),
        ...(sceneRig.readings ?? []).map(({ id }) => id),
        ...joints.map(({ id }) => id),
        ...(input.rig?.channels ?? []).map(({ id }) => id),
        ...(input.rig?.shares ?? []).map(({ id }) => id),
        ...(input.formings?.length
          ? modelFormings(input.formings).channels.map(({ id }) => id)
          : []),
      ])
    : undefined;
  for (const [index, entry] of (input.suppliedLights ?? []).entries()) {
    const id: string = entry.light.id;
    if (lightIds.has(id)) {
      issues.tell(
        "model.light",
        "duplicate",
        ["lights", index, "light", "id"],
        "Two lights have this name.",
        id,
      );
      continue;
    }
    lightIds.add(id);
    let link: string | null = entry.link;
    if (link !== null && !rigLinkIds.has(link) && !frames.has(link)) {
      issues.tell(
        "model.light",
        "reference",
        ["lights", index, "link"],
        `The model has no link "${link}" for this light.`,
        link,
      );
      link = null;
    }
    const placedLight: IAutoMovieModel.ILight =
      link === null && layout.rootTransform
        ? {
            link: null,
            light: {
              ...entry.light,
              transform: compose(layout.rootTransform, entry.light.transform),
            },
          }
        : { link, light: entry.light };
    lights.push(placedLight);
  }
  for (const lamp of lamps) issues.attempt("model.light", [...layout.path(lamp), "at"], () => {
    const at: IAutoMovieTransform = layout.anchor(lamp.at);
    const carrier = support(lamp.at.part, at.translation);
    const link: string | undefined = carrier
      ? (owners.get(carrier.part.id) ?? owners.get(carrier.element.id))
      : undefined;
    lights.push({
      link: link ?? null,
      light: placeLight(lamp, link === undefined ? at : compose(invertFrame(frames.get(link)!), at)),
    });
  });
  /** Ordered pieces indexed by both `element.id` and `part.id`, without duplicates. */
  let piecesByName: Map<string, IModelPiece[]> | undefined;
  const namedPieces = (name: string): readonly IModelPiece[] => {
    if (piecesByName === undefined) {
      piecesByName = new Map();
      for (const piece of pieces) {
        const elementId: string = piece.element.id;
        const partId: string = piece.part.id;
        let byElement: IModelPiece[] | undefined = piecesByName.get(elementId);
        if (!byElement) piecesByName.set(elementId, (byElement = []));
        byElement.push(piece);
        if (partId !== elementId) {
          let byPart: IModelPiece[] | undefined = piecesByName.get(partId);
          if (!byPart) piecesByName.set(partId, (byPart = []));
          byPart.push(piece);
        }
      }
    }
    return piecesByName.get(name) ?? [];
  };
  let materialIds: ReadonlySet<string> | undefined;
  let declaredParts: ReadonlySet<string> | undefined;
  /** What each emission rests at, by the light or the material and its name. */
  const emissions: Map<string, number> = new Map();
  let fillRooms: Map<IAutoMovieModelPart, ReturnType<typeof prepareFillRoom>> | undefined;
  for (const output of input.outputs ?? []) {
    const { to, rest } = output;
    if (
      (to.type === "light" ||
      to.type === "material") &&
      to.property === "emission"
    ) {
      const key: string = JSON.stringify([
        to.type,
        to.type === "light" ? to.light : to.material,
      ]);
      const known: number | undefined = emissions.get(key);
      if (rest !== undefined && known === undefined) emissions.set(key, rest);
      if (
        rest !== undefined &&
        (rest < 0 ||
        (known !== undefined &&
        known !== rest))
      )
        issues.tell("model.output", "range", [...layout.path(output), "rest"],
          "An emission rests at one factor of at least 0 for all of its channels.", rest);
    } else if (rest !== undefined)
      issues.tell("model.output", "unsupported", [...layout.path(output), "rest"],
        "Only an emission rests at what its output states.", rest);
    const missing = (field: string, name: string): void =>
      issues.tell(
        "model.output",
        "reference",
        [...layout.path(output), "to", field],
        `The model has no ${field} of this name.`,
        name,
      );
    const validStream = to.type !== "stream" || checkStream(to, layout.path(output), issues);
    if (rigChannelIds !== undefined && !rigChannelIds.has(output.channel)) {
      issues.tell(
        "model.output",
        "reference",
        [...layout.path(output), "channel"],
        `The model rig has no channel "${output.channel}".`,
        output.channel,
      );
      continue;
    }
    if (to.type === "light" && !lightIds.has(to.light))
      missing("light", to.light);
    else if (
      to.type === "material" &&
      !(materialIds ??= new Set(materials.map((
      { id },
    ) => id))).has(to.material)
    )
      missing("material", to.material);
    else if ("part" in to) {
      const moved: readonly IModelPiece[] = namedPieces(to.part);
      if (!moved.length) missing("part", to.part);
      if (!validStream) continue;
      for (const { part } of moved)
        if (to.type === "fill") {
          const resolved: IAutoMovieModelOutputFill | null = resolveFillOutput(
            part,
            to,
            layout.path(output),
            issues,
            (fillRooms ??= new Map()),
          );
          if (resolved !== null) outputs.push({ ...output, to: resolved });
        } else outputs.push({ ...output, to: { ...to, part: part.id } });
    } else outputs.push({ ...output, to });
  }
  for (const fit of input.fits ?? []) {
    const parts: string[] = [];
    for (const [index, name] of fit.parts.entries()) {
      const named: readonly IModelPiece[] = namedPieces(name);
      // A part that this input makes no copy of lies in nothing.
      if (
        !named.length &&
        !(declaredParts ??= new Set(input.parts.map((
        { id },
      ) => id))).has(name)
      )
        issues.tell("model.fit", "reference", [...layout.path(fit), "parts", index], "The model has no part of this name.", name);
      for (const { part } of named) parts.push(part.id);
    }
    if (fit.contact !== undefined) {
      const direction = fit.contact;
      const depth = issues.attempt("model.fit", [...layout.path(fit), "contact"], () =>
        contactFitDepth(fit, direction, layout.placed.get(fit.parts[0]!)?.frame, namedPieces, solids));
      if (depth !== undefined) fits.push({ parts, depth });
    } else if (fit.depth !== undefined && fit.depth < 0)
      issues.tell("model.fit", "range", [...layout.path(fit), "depth"], "Expected a depth of at least 0.", fit.depth);
    else if (parts.length > 1) fits.push({ ...fit, parts });
  }
  /** Names of joints and sites already read. Placement has told a second one. */
  const seen: Set<string> = new Set(input.joints.map(({ id }) => id));
  const originals = layout.images.contacts.size
    ? new Map<string, IAutoMovieModelPlace>()
    : undefined;
  for (const site of input.sites) {
    if (!site.id || seen.has(site.id)) continue;
    seen.add(site.id);
    const path = layout.path(site);
    let value: IAutoMovieModelPlace;
    let part: string | null;
    try {
      const image = layout.images.contacts.get(site.id);
      if (image) {
        const source = originals!.get(image.of);
        if (!source) throw new RangeError(`Missing source site ${image.of}`);
        value = mirrorPlace(source, site.id, image);
      } else value = modelSite(site, layout, owners);
      if (site.passes === "circle" && site.radius === undefined) {
        value.radius = siteAperture(value.frame, solids.values());
        if (!site.surface) value.surface = siteSurface(value).surface;
      }
      const carrier = support(site.at.part, value.frame.translation);
      part = carrier?.part.id ?? null;
      if (
        carrier &&
        site.materialPart === carrier.element.id &&
        layout.placed.get(carrier.element.id)?.bend
      )
        value.materialPart = carrier.part.id;
      const moved: string | undefined = riders.get(site.id);
      if (moved !== undefined) value.rides = moved;
      else if (site.rides === undefined && carrier) {
        const rides = owners.get(carrier.part.id) ??
          owners.get(carrier.element.id);
        if (rides) value.rides = rides;
      }
    } catch (error) {
      issues.collect(error, "model.site", path);
      continue;
    }
    const carrier: string | undefined = value.rides;
    if (carrier && !frames.has(carrier)) {
      // A site whose joint is not there stays fixed to the model.
      issues.collect(
        left.has(carrier)
          ? new LeftOut("joint", carrier, left.get(carrier))
          : new RangeError(`Missing carrier ${carrier} of ${site.id}`),
        "model.site",
        [...path, "rides"],
      );
      delete value.rides;
    }
    affordances.push(value);
    originals?.set(site.id, value);
    if (part) contacts.push({ id: site.id, part, point: value.frame.translation,
      normal: rotateVector(value.frame.rotation, { x: 0, y: 1, z: 0 }) });
  }
  const keptSuppliedAffordances: IAutoMovieModelPlace[] = [];
  for (const [index, entry] of (input.suppliedAffordances ?? []).entries()) {
    if (!entry.id || seen.has(entry.id)) {
      issues.tell(
        "model.site",
        "duplicate",
        ["affordances", index, "id"],
        "Duplicate affordance name.",
        entry.id,
      );
      continue;
    }
    seen.add(entry.id);
    const placed: IAutoMovieModelPlace = layout.rootTransform
      ? { ...entry, frame: compose(layout.rootTransform, entry.frame) }
      : entry;
    affordances.push(placed);
    keptSuppliedAffordances.push(placed);
  }
  const sited: Set<string> = new Set(affordances.map(({ id }) => id));
  for (const [id, give] of yields) {
    if (give.type === "squeeze") continue;
    const held: string[] = give.held.filter((name) => sited.has(name));
    if (held.length < give.held.length)
      issues.tell(
        "model.yields",
        "reference",
        layout.partPath(id),
        `The ${give.type} hangs without a site that is left out.`,
        give.held.find((name) => !sited.has(name)),
      );
    if (held.length === 0 && give.held.length > 0) {
      yields.delete(id);
      continue;
    }
    // A part of several pieces is carried by each of them.
    const carries: string[] | undefined = give.carries?.flatMap((name) =>
      namedPieces(name).map(({ part }) => part.id),
    );
    yields.set(id, { ...give, held, ...(carries && { carries }) });
  }
  const parts: IAutoMovieModelPart[] = pieces.map(
    (piece: IModelPiece): IAutoMovieModelPart => piece.part,
  );
  const links: Map<string, string> = new Map();
  for (const joint of joints)
    for (const id of joint.parts) links.set(id, joint.id);
  const spans: IAutoMovieCompiledModel.ILine[] = [];
  const linePaths: Map<string, readonly (string | number)[]> = new Map();
  const aligned: Map<string, IAutoMovieTransform> = new Map();
  for (const line of lines) {
    const path = layout.path(line);
    const tell = (
      kind: "range" | "reference" | "unsupported",
      field: string,
      reason: string,
    ): void =>
      issues.tell("model.line", kind, [...path, field], reason, line.id);
    try {
      let { radius = null, length, matter = null, deviation, density, share } = line;
      const { id, section = null, from, to, density: _density, share: _share, radius: _radius, section: _section,
        length: _length, matter: _matter, deviation: _deviation, through: _through, hangs, ...rest } = line;
      if (radius !== null && section !== null) {
        tell("unsupported", "radius", `Line ${id} needs a radius or a section`);
        radius = null;
      }
      if (radius === null && section === null)
        throw new RangeError(`Line ${id} needs a radius or a section`);
      if (
        radius !== null && radius <= 0 ||
        section && Math.min(section.width, section.thickness, vector3.length(section.across)) <= 0
      )
        throw new RangeError(`Invalid line dimensions or mass basis on ${id}`);
      // A length, a mass or a matter that no line has is told, and the line is drawn without it.
      if (length !== undefined && length < 0) {
        tell(
          "range",
          "length",
          `Invalid line dimensions or mass basis on ${id}`,
        );
        length = undefined;
      }
      if (density !== undefined && density <= 0) {
        tell(
          "range",
          "density",
          `Invalid line dimensions or mass basis on ${id}`,
        );
        density = undefined;
      }
      if (share !== undefined && share < 0) {
        tell(
          "range",
          "share",
          `Invalid line dimensions or mass basis on ${id}`,
        );
        share = undefined;
      }
      if (matter && !isCordMatter(matter)) {
        tell(
          "range",
          "matter",
          `The matter of line ${id} needs a stretch above 0 and no other value below it`,
        );
        matter = null;
      }
      if (
        deviation !== undefined &&
        (deviation <= 0 ||
        matter === null ||
        length === undefined)
      ) {
        tell(
          "range",
          "deviation",
          `The deviation of line ${id} needs a value above 0, and the matter and the length of the line`,
        );
        deviation = undefined;
      }
      const appearance = {
        ...rest,
        ...(density !== undefined && { density }),
        ...(share !== undefined && { share }),
      };
      const spec: IAutoMovieCompiledModel.ILine = {
        id,
        radius,
        section: section && { ...section, across: across(from, section.across) },
        length: length ?? null,
        ...(line.through?.length && { through: line.through.map((pass, i) => passed(pass, path, i)) }),
        ...(hangs && { hangs }),
        matter,
        ...(deviation !== undefined && { deviation }),
        from: endpoint(from, () =>
          tell("reference", "from", "A line overhang requires a named contact"),
        ),
        to: endpoint(to, () =>
          tell("reference", "to", "A line overhang requires a named contact"),
        ),
      };
      const checked: boolean = spec.through?.some((pass) => pass.round?.clearance !== undefined) ??
        false;
      const resolved = resolveLine(
        spec,
        parts,
        affordances,
        checked ? path : undefined,
      );
      const { span, bars: points = resolved.points, frames: turned } = resolved;
      // A mechanism may miss the length by what the line measures across, and an elastic line is stretched.
      const reach = section ? section.thickness / 2 : radius!;
      if (
        length !== undefined &&
        !matter?.stretch &&
        span.length > length + reach
      )
        issues.warnings.push(familyFinding("model.line", "range", [...path, "length"], length,
          `Line ${id} is ${length} m long, and its way at rest ${span.length} m.`,
          "State its true length, bring its ends together, or state how its matter stretches."));
      if (resolved.warnings) issues.warnings.push(...resolved.warnings);
      for (const [site, frame] of turned) {
        // The first line keeps the site, and this one leaves it at its own angle.
        if (aligned.has(site))
          issues.tell("model.line", "unsupported", path, `Several lines orient ${site}`, line.id);
        else aligned.set(site, frame);
      }
      // The line is drawn with its tails. Only its rest volume contributes to
      // the assembly mass. No rigid collision is implied.
      const form = lineForm(spec, resolved, physics !== null);
      // The material asks nothing of a shape. The length of the way is summed only
      // for a reader of the shape's height, such as a finish drawn over the line.
      const stated: Omit<IAutoMovieModelElement, "shape"> = { id, ...appearance };
      let summed: number | undefined;
      const way = (): number => {
        if (summed === undefined) {
          summed = 0;
          for (const [i, point] of points.entries())
            if (i > 0) summed += vector3.distance(points[i - 1]!, point);
        }
        return summed;
      };
      const element: IAutoMovieModelElement = {
        ...stated,
        shape: section
          ? {
              type: "box",
              width: section.width,
              get height(): number {
                return way();
              },
              depth: section.thickness,
            }
          : {
              type: "cylinder",
              get height(): number {
                return way();
              },
              radius: radius!,
            },
      };
      const material = modelMaterial(stated, materials, assets, issues, path);
      const part: IAutoMovieModelPart = {
        id,
        name: id,
        geometry: form.geometry,
        transform: form.frame,
        material,
        attachedBone: null,
      };
      layout.placed.set(id, { element, frame: identity(), forms: [form] });
      parts.push(part);
      pieces.push({ element, part, form, frame: form.frame });
      features.push({
        source: { path: [id] },
        partId: id,
        frame: form.frame,
        cells: [],
      });
      spans.push(spec);
      if (checked) linePaths.set(id, path);
    } catch (error) {
      issues.collect(error, "model.line", path);
    }
  }
  if (aligned.size) {
    for (const [i, site] of affordances.entries()) {
      const frame = aligned.get(site.id);
      if (frame) affordances[i] = { ...site, frame };
    }
    for (const [i, site] of contacts.entries()) {
      const frame = aligned.get(site.id);
      if (frame)
        contacts[i] =
          { ...site, normal: rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }) };
    }
  }
  const { masses, properties, moments }: ReturnType<typeof modelMass> = issues.attempt("model.mass", ["physics"], () =>
    modelMass(input, layout, pieces, made, issues)) ?? { masses: {}, properties: null, moments: {} };
  const unweighed: IModelRecord["unweighed"] = unweighedParts(
    input,
    layout,
    pieces,
    masses,
  );
  const acoustic = physics?.acoustic ?? made(physics?.material)?.acoustic ?? input.acoustic;
  const contact = physics?.rests ? { rests: physics.rests } : {};
  // An unknown material is told where the model names it. A common one goes on by its
  // name, which no stated record may carry.
  const [rests, ground] = [physics?.rests, physics?.ground]
    .map((material) => typeof material === "string" ? made(material) && material : made(material));
  const pair = rests && ground ? modelFriction(rests, ground) : null;
  if (rests && ground && !pair) issues.warnings.push(familyFinding("model.friction", "missing", ["physics", "ground"], materialId(ground),
    `No measured friction for ${materialId(rests)} against ${materialId(ground)}, so the model states none for its ground.`,
    "State the measured pair on one of the two materials."));
  const restitution: number | null = modelRestitution(
    physics?.restitution,
    ["physics", "restitution"],
    issues,
  );
  const { entity, sites, statedRig }: ReturnType<typeof modelEntity> = issues.attempt("model.entity", ["rig"], () =>
    modelEntity(input, layout, pieces, assembly, moments, solids, restitution, issues, nested)) ?? { entity: null, sites: [], statedRig: null };
  const partIds: ReadonlySet<string> = new Set(parts.map(({ id }) => id));
  const suppliedStems: Record<string, IAutoMovieMotionBranch> = {};
  if (input.suppliedStems !== undefined) {
    for (const [partId, branch] of Object.entries(input.suppliedStems)) {
      if (!partIds.has(partId)) {
        issues.tell(
          "model.assembly",
          "reference",
          ["stems", partId],
          `The model has no part "${partId}" for this stem.`,
          partId,
        );
        continue;
      }
      suppliedStems[partId] = branch;
    }
  }
  const resolvedStems: Record<string, IAutoMovieMotionBranch> = {
    ...Object.fromEntries(
      pieces.flatMap(({ part, form }) =>
        form.stem ? [[part.id, form.stem] as const] : [],
      ),
    ),
    ...suppliedStems,
  };
  const needsRigValidation: boolean =
    sceneRig !== null ||
    input.partBindings !== undefined ||
    input.suppliedBody !== undefined ||
    keptSuppliedAffordances.length > 0 ||
    parts.some(
      (part) =>
        part.attachedBone !== null ||
        (part.geometry.type === "mesh" &&
          (part.geometry.mesh.skin !== null ||
            part.geometry.mesh.targets !== undefined ||
            part.geometry.mesh.colors !== undefined ||
            part.geometry.mesh.moreUvs !== undefined ||
            part.geometry.mesh.reliefWeights !== undefined)),
    );
  if (needsRigValidation) {
    validateAssembledRig(
      parts,
      sceneRig,
      properties ? null : (input.suppliedBody ?? null),
      keptSuppliedAffordances.length > 0 ? keptSuppliedAffordances : null,
      (index: number) => {
        const piece: IModelPiece | undefined = pieces[index];
        return piece ? layout.partPath(piece.element.id) : ["parts", index];
      },
      owners,
      issues,
    );
  }
  const model: IAutoMovieCompiledModel = {
    id: input.id,
    name: input.name,
    archetype: input.family,
    parts,
    materials,
    images,
    affordances,
    cells,
    masses,
    properties,
    surfaces: Object.fromEntries(surfaces),
    ...(substances.size && { substances: Object.fromEntries(substances) }),
    frictions: Object.fromEntries(frictions),
    yields: Object.fromEntries(yields),
    entity,
    material: physics ? materialId(physics.material) : null,
    contact: outcome ?? input.suppliedBody?.contact ?? null,
    friction: pair?.static ?? input.suppliedBody?.friction ?? null,
    kineticFriction: pair?.kinetic ?? input.suppliedBody?.kineticFriction ?? null,
    restitution: restitution ?? input.suppliedBody?.restitution ?? null,
    ...(acoustic ? { acoustic } : {}),
    drag: modelDrag(physics?.drag) ?? input.suppliedBody?.drag ?? null,
    spans,
    stems: resolvedStems,
    fractures: modelFragments(
      input.fragments,
      pieces,
      affordances,
      issues,
      layout.path,
    ),
    dimensions: properties && input.dimensions.mass === undefined
      ? { ...input.dimensions, mass: properties.mass }
      : input.dimensions,
    provenance: properties
      ? {
          ...input.provenance,
          units: { mass: "kg", ...input.provenance.units },
        }
      : input.provenance,
  };
  const body: IAutoMovieBody | null = !properties
    ? (input.suppliedBody ?? null)
    : {
        mass: properties.mass,
        centerOfMass: properties.centerOfMass,
        ...(pair && { friction: pair.static, kineticFriction: pair.kinetic }),
        ...(model.restitution === null ? {} : { restitution: model.restitution }),
        ...(model.drag ? { drag: model.drag } : {}),
        ...(model.contact ? { contact: model.contact } : {}),
      };
  let clear: string | undefined;
  if (input.drawings?.length)
    applyModelDrawings(input.drawings, parts, byPath, layout.path, issues, {
      ...(surface && { surface }),
      link: (id) => links.get(id),
      undrawn: () => {
        clear ??= modelMaterial(
          { id: "undrawn", opacity: 0 }, materials, assets, issues, []);
        return clear;
      },
    });
  if (input.drawings?.length && layout.images.parts.size)
    mirrorDrawings(layout.images, pieces, parts);
  // A child contributes its original forms to layout, even through several assemblies.
  // Keep only the substitutions. Rendering still uses the published parts above.
  let layoutGeometry: Map<number, IAutoMovieModelPart["geometry"]> | undefined;
  if (input.drawings?.length || mounts.length)
    for (const [index, { form }] of pieces.entries())
      if (form.geometry !== parts[index]!.geometry)
        (layoutGeometry ??= new Map()).set(index, form.geometry);
  const scene: IAutoMovieModel = {
    id: model.id,
    name: input.sceneName !== undefined ? input.sceneName : model.name,
    origin: "generated",
    parts,
    materials,
    images: model.images,
    body,
    affordances,
    asset: null,
    ...(sceneRig && { rig: sceneRig }),
    ...(lights.length && { lights }),
    ...(outputs.length && { outputs }),
    ...(fits.length && { fits }),
    ...(Object.keys(suppliedStems).length && { stems: suppliedStems }),
    ...(model.acoustic ? { acoustic: model.acoustic } : {}),
  };
  return {
    ...(layoutGeometry && { layoutGeometry }),
    ...(linePaths.size && { linePaths: Object.fromEntries(linePaths) }),
    ...(assembly.drives.size && { drives: Object.fromEntries(assembly.drives) }),
    ...(statedRig && { statedRig }),
    ...(assembly.laws.length && { laws: assembly.laws }),
    ...contact,
    model,
    scene,
    sites,
    joints,
    contacts,
    features,
    moments,
    unweighed,
    solids: Object.fromEntries(solids),
    links: Object.fromEntries(links),
  };

  function support(
    reference: IAutoMovieModelLine.IEnd["part"],
    point: IAutoMovieVector3,
  ): IModelPiece | null {
    const name = modelPartName(reference);
    if (name === null) return null;
    const path = typeof reference === "object" && reference
      ? reference.path
      : [name];
    const feature = typeof reference === "object" && reference
      ? reference.feature
      : undefined;
    if (issues.blocked.has(name)) throw issues.lost(name);
    const found = pathValue(byPath, path);
    const single = feature === undefined
      ? undefined
      : found?.features.get(feature);
    // A part of one form names it as feature 0 or not at all.
    const group = single
      ? [single]
      : feature === undefined || feature === 0
        ? found?.group
        : undefined;
    if (!group?.length)
      throw new RangeError(`Missing model support ${JSON.stringify(feature === undefined ? path : [path, feature])}`);
    const placed = layout.placed.get(name);
    if (placed?.bend && feature === undefined)
      return group[bendIndex(placed, reference, point)]!;
    const owner = owners.get(group[0]!.part.id) ?? owners.get(name);
    if (
      group.some(({ part }) => (owners.get(part.id) ?? owners.get(name)) !== owner)
    )
      throw new RangeError(`Select one moving carrier on ${name}`);
    return group[0]!;
  }

  /** A direction at a line's end, in the frame of what carries that end. */
  function across(
    end: IAutoMovieModelLine.IEnd,
    way: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const unit: IAutoMovieVector3 = vector3.normalize(way);
    if (end.contact) return unit;
    const piece = support(end.part, layout.anchor(end).translation);
    const rest: IAutoMovieVector3 = end.axes === "model"
      ? unit
      : rotateVector(layout.anchor({ part: end.part }).rotation, unit);
    return piece ? rotateVector(inverse(piece.frame.rotation), rest) : rest;
  }

  /** What a line passes, in the frames of what carries it. */
  function passed(
    { at, round }: IAutoMovieModelLine.IPass, path: readonly (string | number)[], index: number,
  ): IAutoMovieCompiledModel.ILinePass {
    if (
      round &&
      (round.radius <= 0 ||
      [round.axis, round.side].some((way) => way && vector3.length(way) <= 0))
    )
      throw new RangeError("A round body needs a radius above 0 and directions of a length");
    let clearance: number | undefined = round?.clearance;
    if (
      clearance !== undefined &&
      round &&
      (clearance < 0 ||
      round.radius + clearance === Infinity)
    ) {
      issues.tell(
        "model.line",
        "range",
        [...path, "through", index, "round", "clearance"],
        "Expected a nonnegative clearance with a representable total radius.",
        clearance,
      );
      clearance = undefined;
    }
    let drive: IAutoMovieModelLine.IDrive | undefined;
    if (round?.drive !== undefined) {
      const rawDrive: IAutoMovieModelLine.IDrive = round.drive;
      if (rawDrive.friction < 0 || rawDrive.friction === Infinity) {
        issues.tell(
          "model.line",
          "range",
          [...path, "through", index, "round", "drive", "friction"],
          "Expected a nonnegative finite round guide friction coefficient.",
          rawDrive.friction,
        );
      } else if (
        rawDrive.sliding !== undefined &&
        (rawDrive.sliding < 0 || rawDrive.sliding > rawDrive.friction)
      ) {
        issues.tell(
          "model.line",
          "range",
          [...path, "through", index, "round", "drive", "sliding"],
          "Expected a nonnegative sliding friction coefficient not exceeding static friction.",
          rawDrive.sliding,
        );
      } else {
        drive = {
          friction: rawDrive.friction,
          ...(rawDrive.sliding !== undefined
            ? { sliding: rawDrive.sliding }
            : {}),
        };
      }
    }
    return {
      at: endpoint(at, () => {}),
      round: round
        ? {
            radius: round.radius,
            ...(clearance !== undefined && { clearance }),
            axis: round.axis ? across(at, round.axis) : null,
            side: round.side ? across(at, round.side) : null,
            ...(drive !== undefined && { drive }),
          }
        : null,
    };
  }

  function endpoint(
    end: IAutoMovieModelLine.IEnd,
    tell: () => void,
  ): IAutoMovieCompiledModel.ILineEnd {
    if (end.contact) return { type: "affordance", affordance: end.contact,
      ...(end.overhang === undefined ? {} : { overhang: end.overhang }) };
    if (end.overhang !== undefined) tell();
    const at: IAutoMovieVector3 = layout.anchor(end).translation;
    const piece = support(end.part, at);
    if (!piece) return { type: "part", part: null, at };
    const local: IAutoMovieTransform = invertFrame(piece.frame);
    return {
      type: "part",
      part: piece.part.id,
      at: preparePoint({ position: local.translation, rotation: local.rotation })(
        at,
      ),
    };
  }
}

function isIdentityTransform(transform: IAutoMovieTransform): boolean {
  const { translation, rotation, scale } = transform;
  return (
    translation.x === 0 &&
    translation.y === 0 &&
    translation.z === 0 &&
    rotation.x === 0 &&
    rotation.y === 0 &&
    rotation.z === 0 &&
    rotation.w === 1 &&
    scale.x === 1 &&
    scale.y === 1 &&
    scale.z === 1
  );
}
