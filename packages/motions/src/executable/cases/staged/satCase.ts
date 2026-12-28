import type { IStagedCase } from "./IStagedCase";
import { placeSitter } from "./placeSitter";
import { setCase } from "./setCase";

/**
 * A set whose person sits at the begin instead of standing. Every metre of its positions counts from
 * where the same part of the sitter was.
 */
export function satCase(name: string, { legs, ...sitter }: satCase.ISitter, set: setCase.ISet): IStagedCase {
  const shown: IStagedCase = setCase(name, set);
  return {
    name,
    stage: (person) => {
      const placed = placeSitter({ ...sitter, id: "a", person });
      if (legs === undefined) return shown.stage(person, placed);
      const { body } = placed;
      const { start } = body;
      const values = (start?.values ?? []).map((value) => {
        const joint = value.axis === "flexion" ? (["UpperLeg", "LowerLeg", "Foot"] as const).find((part) => value.of === `left${part}` || value.of === `right${part}`) : undefined;
        return joint === undefined ? value : { ...value, value: legs[joint] };
      });
      const sits = start === undefined ? body : { ...body, start: { ...start, values } };
      return shown.stage(person, { ...placed, body: sits });
    },
  };
}
export namespace satCase {
  /** How the person sits at the begin. */
  export interface ISitter extends Pick<Parameters<typeof placeSitter>[0], "on" | "sole" | "ahead" | "facing" | "values"> {
    /** Degrees of flexion in both legs, where the feet are not on the ground. */
    readonly legs?: Readonly<Record<"UpperLeg" | "LowerLeg" | "Foot", number>>;
  }
}
