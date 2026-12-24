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
    stage: () => {
      const { bodies, ...stage } = shown.stage();
      const { body } = placeSitter({ person: "m-average", ...sitter, id: "a" });
      const { start } = body;
      const values = (start?.values ?? []).map((value) => {
        const joint = value.axis === "flexion" ? (["UpperLeg", "LowerLeg", "Foot"] as const).find((part) => value.of === `left${part}` || value.of === `right${part}`) : undefined;
        return joint === undefined || legs === undefined ? value : { ...value, value: legs[joint] };
      });
      const sits = start === undefined ? body : { ...body, start: { ...start, values } };
      return { ...stage, bodies: bodies.map((other) => (other.id === "a" ? sits : other)) };
    },
  };
}
export namespace satCase {
  /** How the person sits at the begin. */
  export interface ISitter extends Pick<Parameters<typeof placeSitter>[0], "on" | "sole" | "ahead" | "facing" | "values"> {
    /** Who sits. The person of the cases when absent. */
    readonly person?: Parameters<typeof placeSitter>[0]["person"];

    /** Degrees of flexion in both legs, where the feet are not on the ground. */
    readonly legs?: Readonly<Record<"UpperLeg" | "LowerLeg" | "Foot", number>>;
  }
}
