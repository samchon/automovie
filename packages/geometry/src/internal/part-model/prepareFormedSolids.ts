import type {
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieRigForm,
  IAutoMovieTransform,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { freezeDrawings } from "../model-runtime/freezeDrawings";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { prepareFormSamples } from "./prepareFormSamples";
import { sampleRigForm } from "./sampleRigForm";

/**
 * Prepare the solids of each part in the model at rest, those that a channel changes at
 * the value that a pose gives the channel.
 *
 * A pose then moves them rigidly with their link, as it moves a solid that never changes.
 * At the rest value of its channel, a form keeps the stored solids. Any other value is
 * built when a question first names a part of the form.
 *
 * @param rest Where a link stands at rest, null for the model's own frame, and the rest
 *   value of a channel.
 * @returns Takes a part, the value of each channel and who hears what a shape between two
 *   rows misses. Without a hearer the first miss throws. Each form retains the last
 *   64 sampled values with their findings. Call clear to release them sooner.
 */
export function prepareFormedSolids(
  solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>,
  forms: readonly IAutoMovieModelProducts.IForm[] | undefined,
  rest: {
    readonly link: (id: string) => IAutoMovieTransform | null;
    readonly channel: (id: string) => number;
  },
): {
  (part: string, channel: (id: string) => number, issues?: ModelIssues): readonly IAutoMoviePhysicalShape[];
  clear(): void;
} {
  const still = (part: string): readonly IAutoMoviePhysicalShape[] =>
    Object.hasOwn(solids, part) ? solids[part]! : NONE;
  if (!forms?.length) return Object.assign(still, { clear: () => undefined });
  const changing: Map<string, ReturnType<typeof prepareForm>> = new Map();
  for (const { link, form } of forms) {
    // A part that only draws a face of another one has no solid to change.
    const parts: readonly string[] = form.replace.filter((id) => still(id).length > 0);
    if (parts.length === 0) continue;
    const read = prepareForm(link, form, parts);
    for (const id of parts) changing.set(id, read);
  }
  return Object.assign(
    (part: string, channel: (id: string) => number, issues?: ModelIssues) =>
      changing.get(part)?.read(part, channel, issues) ?? still(part),
    { clear: () => {
      for (const reader of new Set(changing.values())) reader.clear();
    } },
  );

  function prepareForm(
    link: string,
    form: IAutoMovieRigForm,
    parts: readonly string[],
  ) {
    type Built = Map<string, IAutoMoviePhysicalShape[]>;
    type Report = Pick<ReturnType<typeof sampleRigForm>, "errors" | "warnings">;
    const home: number = rest.channel(form.channel);
    let move: ReturnType<typeof prepareCompose> | null | undefined;
    const samples = prepareFormSamples(form, (value) => {
      const { solids: shapes, errors, warnings } = sampleRigForm(form, value);
      return { value, built: place(shapes), errors, warnings };
    });
    return {
      clear: samples.clear,
      read(
        part: string,
        channel: (id: string) => number,
        issues: ModelIssues | undefined,
      ): readonly IAutoMoviePhysicalShape[] | undefined {
        const value: number = channel(form.channel);
        if (Object.is(value, home)) return undefined;
        const report = samples.read(value);
        if (report.errors.length || report.warnings.length) tell(report, issues);
        return report.built.get(part) ?? NONE;
      },
    };

    /** Share out the solids among the parts in their order. Any beyond the last part go to it. */
    function place(shapes: readonly IAutoMoviePhysicalShape[]): Built {
      if (move === undefined) {
        const frame: IAutoMovieTransform | null = rest.link(link);
        move = frame && prepareCompose({
          position: frame.translation,
          rotation: frame.rotation,
        });
      }
      const built: Built = new Map();
      for (const [i, shape] of shapes.entries()) {
        const id: string = parts[Math.min(i, parts.length - 1)]!;
        const own: IAutoMoviePhysicalShape = {
          ...shape,
          ...(shapes.length === parts.length && { id }),
          ...(move && { transform: move(shape.transform) }),
        };
        const list = built.get(id);
        if (list) list.push(own);
        else built.set(id, [own]);
      }
      // Every question at this value shares the hulls, as it shares the stored ones.
      freezeDrawings({ parts: [], solids: Object.fromEntries(built) });
      return built;
    }

    function tell(report: Report & { value: number }, issues: ModelIssues | undefined): void {
      if (!issues) {
        const [first] = report.errors;
        if (first) throw new RangeError(first.reason);
        return;
      }
      for (const severity of ["errors", "warnings"] as const)
        for (const { kind, segments, reason, fix, expected } of report[severity]) {
          // A sweep asks many values, which may all miss the same.
          if (!issues.firstFormFinding(form.solidId, severity, kind, segments, reason)) continue;
          issues[severity].push({
            ...familyFinding("model.reader", kind, ["part", form.solidId, "form", ...segments],
              report.value, reason, fix, expected),
            ...(severity === "warnings" && { severity: "warning" as const }),
          });
        }
    }
  }
}

const NONE: readonly IAutoMoviePhysicalShape[] = [];
