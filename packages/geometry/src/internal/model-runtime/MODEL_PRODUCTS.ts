import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerModel,
  IAutoMovieModelProducts,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { materialId } from "../physical-material/materialId";
import { physicalMaterial } from "../physical-material/physicalMaterial";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { assumedFriction } from "./assumedFriction";
import { modelFills } from "./modelFills";
import { modelFreedoms } from "./modelFreedoms";
import { modelFriction } from "./modelFriction";
import { statedPoseCouplings } from "./statedPoseCouplings";

/** Read each product that a record holds without a computation of its own. */
export const MODEL_PRODUCTS: {
  readonly [Type in keyof IAutoMovieModelProducts]?: (
    record: IModelRecord,
    demand: Extract<IAutoMovieCompilerModel.IProduct[1], { readonly type: Type }>,
    issues: ModelIssues,
  ) => IAutoMovieModelProducts[Type];
} = {
  features: ({ features }) => features,
  body: ({ scene }) => scene.body,
  scene: ({ scene }) => scene,
  contacts: ({ contacts }) => contacts,
  affordances: ({ model }) => model.affordances,
  sites: ({ sites }) => sites,
  entity: ({ model }) => model.entity,
  statedRig: ({ statedRig }) => statedRig ?? null,
  properties: ({ model }) => model.properties,
  masses: ({ model }) => model.masses,
  moments: ({ moments }) => moments,
  unweighed: ({ unweighed }) => unweighed,
  fills: ({ scene }, _demand, issues) => modelFills(scene, issues),
  convexCells: ({ model }) => model.cells,
  solids: ({ solids }) => solids,
  fixedParts: ({ model, links }) => {
    const lines: ReadonlySet<string> = new Set(model.spans.map(({ id }) => id));
    return model.parts
      .filter(({ id }) => !lines.has(id) && !Object.hasOwn(links, id))
      .map(({ id }) => id);
  },
  joints: ({ joints }) => joints,
  freedoms: ({ joints, laws, statedRig }) => {
    const base = laws ?? [];
    const extra = statedPoseCouplings(
      joints,
      statedRig,
      new Set(base.map(({ id }) => id)),
    );
    return modelFreedoms(joints, extra.length ? [...base, ...extra] : base);
  },
  lines: ({ model }) => model.spans,
  beams: ({ model }) => model.stems,
  friction,
  surface: ({ model }, { part }) => {
    const resolved: string = resolvePartId(model, part);
    if (Object.hasOwn(model.surfaces, resolved))
      return surfaceOf(model, resolved);
    throw new RangeError(`No measured surface for ${part}`);
  },
  substances: ({ model, solids }) => {
    // A supplied model names materials on its solids alone, and only a common name has a record.
    const solid: readonly string[] = Object.values(solids)
      .flatMap((shapes) => shapes.map(({ material }) => material))
      .filter((id) => Object.hasOwn(COMMON_MATERIALS, id));
    return Object.fromEntries(
      [...new Set([...Object.values(model.surfaces), ...solid])].map((id) => [
        id,
        substanceOf(model, id),
      ]),
    );
  },
  frictions: ({ model }) => model.frictions,
  yields: ({ model }) => model.yields,
  dimensions: ({ model }) => model.dimensions,
  provenance: ({ model }) => model.provenance,
  acoustic: ({ model }) => model.acoustic,
  restitution: ({ model }) => model.restitution,
  drag: ({ model }) => model.drag,
  outcome: ({ model }) => model.contact,
};

function friction(
  { model, rests }: IModelRecord,
  { part, against: other }: IAutoMovieCompilerModel.IFriction,
  issues: ModelIssues,
): IAutoMovieModelProducts.IFriction {
  const resolved: string | null =
    part === null ? null : resolvePartId(model, part);
  const against: string = materialId(other);
  const own = resolved !== null && Object.hasOwn(model.frictions, resolved)
    ? model.frictions[resolved]!.find((pair) => pair.against === against)
    : undefined;
  if (own)
    return { static: own.static, kinetic: own.kinetic, source: own.source };
  const surface = resolved === null
    ? rests
    : Object.hasOwn(model.surfaces, resolved) && surfaceOf(model, resolved);
  if (!surface)
    return issues.fail(
      "model.friction",
      "reference",
      ["part"],
      part === null
        ? "No resting material was declared."
        : "The selected part has no stated surface.",
      part,
    );
  const measured = modelFriction(surface, other);
  if (measured) return measured;
  const reason: string = `No measured friction for ${materialId(surface)} against ${against}.`;
  const assumed = assumedFriction(surface, other);
  if (!assumed)
    return issues.fail("model.friction", "unsupported", ["against"], reason, against);
  issues.warnings.push(
    familyFinding(
      "model.friction",
      "missing",
      ["against"],
      against,
      `${reason} ${assumed.source}.`,
      "State the measured pair on one of the two materials.",
    ),
  );
  return assumed;
}

/** Resolve a logical multi-form element name to its first compiled part id when not directly keyed. */
function resolvePartId(
  model: IModelRecord["model"],
  part: string,
): string {
  if (
    Object.hasOwn(model.surfaces, part) ||
    Object.hasOwn(model.frictions, part)
  )
    return part;
  return model.parts.find((candidate) => candidate.name === part)?.id ?? part;
}

/** A material the model states itself reads as its record, a common one by name. */
function surfaceOf(
  { surfaces, substances }: IModelRecord["model"],
  part: string,
): AutoMovieModelMaterial {
  const id: string = surfaces[part]!;
  return substances && Object.hasOwn(substances, id) ? substances[id]! : id;
}

function substanceOf(
  { substances }: IModelRecord["model"],
  id: string,
): IAutoMovieModelSubstance {
  return substances && Object.hasOwn(substances, id)
    ? substances[id]!
    : physicalMaterial(id);
}
