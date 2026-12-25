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
  const garment = request.run<Garment, "reference">(site, (context) => {
    const member = context.member("garment", source.id, "target" in source ? source.scope : undefined);
    if (!member) return { success: false, value: null, errors: [familyFinding("model.cut", "reference",
      [], source.id, "Missing garment.", "Select a declared garment.")] };
    return { success: true, value: {
      type: "garment", id: source.id, name: member.field("name")!.value,
      pieces: member.field("pieces")!.value, seams: member.field("seams")!.value, density: member.field("density")!.value,
      figures: member.field("figures")?.value, unknowns: member.field("unknowns")?.value,
      solve: member.field("solve")?.value, closures: member.field("closures")?.value,
      overlays: member.field("overlays")?.value, folds: member.field("folds")?.value,
      finishes: member.field("finishes")?.value, fabric: member.field("fabric")?.value,
      passages: member.field("passages")?.value, holds: member.field("holds")?.value,
      sites: member.field("sites")?.value, solids: member.field("solids")?.value, limits: member.field("limits")?.value, spacing: member.field("spacing")?.value,
    } };
  });
  if (!garment.success) return garment;
  const errors: IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">[] = [];
  const names: Set<string> = new Set();
  const sections: Map<string, IAutoMovieGarmentSection> = new Map();
  if (demand.dressing) {
    for (const figure of garment.value.figures ?? []) collect(figure.value);
    for (const name of names) {
      const section = request.model.product(demand.dressing, {
        type: "section",
        name,
      });
      if (!section.success) errors.push(...section.errors);
      if (section.value === null)
        return { success: false, value: null, errors };
      sections.set(name, section.value);
    }
  }
  const answer = request.run(site, (context) =>
    cut(context, garment.value, Object.fromEntries(sections)),
  );
  return errors.length
    ? beside({ success: false, value: null, errors }, answer)
    : answer;

  function collect(formula: IAutoMovieGarmentDeclaration.Formula): void {
    if (typeof formula !== "object") return;
    if ("section" in formula) names.add(formula.section);
    else if (formula.type === "tan") collect(formula.degrees);
    else if (formula.type === "leastBy") {
      for (const option of formula.values) {
        collect(option.by);
        collect(option.value);
      }
    } else for (const child of formula.values) collect(child);
  }
}
