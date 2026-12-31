import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { beside } from "../family/beside";
import { familyFinding } from "../family/familyFinding";
import { collectSectionNames } from "../garment-cut/collectSectionNames";
import { expandGarmentGroups } from "../garment-cut/expandGarmentGroups";
import type { installCut } from "../garment-cut/installCut";

export function modelCut(
  request: IAutoMovieCompilerRequest, cut: ReturnType<typeof installCut>,
  source: IAutoMovieCompilerModel.IInput<"garment">, demand: IAutoMovieCompilerModel.ICut,
): IAutoMovieResult<
  IAutoMovieGarmentCut, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, IAutoMovieGarmentCut | null
> {
  type Garment = IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration>;
  const site: IAutoMovieCompilerRequest.ISite = "target" in source
    ? { selection: source }
    : { local: source };
  const garment = request.run<Garment, IAutoMovieModelReader.Finding, Garment | null>(site, (context) => {
    const member = context.member("garment", source.id, "target" in source ? source.scope : undefined);
    if (!member) return { success: false, value: null, errors: [familyFinding("model.cut", "reference",
      [], source.id, "Missing garment.", "Select a declared garment.")] };
    return expandGarmentGroups({
      type: "garment", id: source.id, name: member.field("name")!.value,
      groups: member.field("groups")?.value,
      pieces: member.field("pieces")!.value, seams: member.field("seams")!.value, density: member.field("density")!.value,
      figures: member.field("figures")?.value, unknowns: member.field("unknowns")?.value,
      solve: member.field("solve")?.value, closures: member.field("closures")?.value,
      overlays: member.field("overlays")?.value, folds: member.field("folds")?.value,
      finishes: member.field("finishes")?.value, fabric: member.field("fabric")?.value,
      passages: member.field("passages")?.value, holds: member.field("holds")?.value,
      sites: member.field("sites")?.value, solids: member.field("solids")?.value, limits: member.field("limits")?.value, spacing: member.field("spacing")?.value,
    });
  });
  if (!garment.success && garment.value === null) return { ...garment, value: null };
  const expanded = garment.value!;
  const errors: IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">[] =
    garment.success ? [] : [...garment.errors];
  const warnings: typeof errors = [...(garment.warnings ?? [])];
  const sections: Map<string, IAutoMovieGarmentSection> = new Map();
  let joints: Parameters<typeof cut>[4];
  if (demand.dressing) {
    const landmarks = new Set<string>();
    const draft = collectSectionNames(expanded.figures, landmarks);
    if (landmarks.size) {
      const wearer = request.model.product(demand.dressing, { type: "wearer", stance: [] });
      if (wearer.warnings) warnings.push(...wearer.warnings);
      if (!wearer.success) errors.push(...wearer.errors);
      if (wearer.value) {
        const points = wearer.value.joints;
        joints = Object.fromEntries([...landmarks].filter((name) => Object.hasOwn(points, name))
          .map((name) => [name, points[name]]));
      }
    }
    const names: Set<string> = new Set(draft);
    for (const { fit } of expanded.passages ?? [])
      if (fit?.section !== undefined) names.add(fit.section);
    for (const name of names) {
      const section = request.model.product(demand.dressing, {
        type: "section",
        name,
      });
      if (section.warnings) warnings.push(...section.warnings);
      if (!section.success) errors.push(...section.errors);
      if (section.value === null) {
        if (draft.has(name))
          return { success: false, value: null, errors, ...(warnings.length && { warnings }) };
        continue;
      }
      sections.set(name, section.value);
    }
  }
  const answer = request.run(site, (context) =>
    cut(context, expanded, Object.fromEntries(sections), undefined, joints),
  );
  return beside<IAutoMovieGarmentCut, (typeof errors)[number]>(
    errors.length
      ? { success: false, value: null, errors, warnings }
      : { success: true, value: null, warnings },
    answer,
  );
}
