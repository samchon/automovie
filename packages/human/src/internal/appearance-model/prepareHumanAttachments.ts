import type { IAutoMovieHumanError, IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import type { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import type { IHumanLashDiagnostic } from "../eyelashes/IHumanLashDiagnostic";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import type { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import { readHumanAttachmentSelection } from "../parameter-resolution/readHumanAttachmentSelection";
import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";
import type { IHumanAppearanceSource } from "./IHumanAppearanceSource";

/** Resolve the selected side before its hairs are sampled and bound. */
export function prepareHumanAttachments(
  skin: IAutoMovieHumanPreparedSkin,
  appearance: IHumanAppearanceSource,
  factories: IAutoMovieHumanPartFactories | undefined,
  findings: IHumanAppearanceFinding[],
): {
  readonly scalp?: IAutoMovieHumanPartFactories.IAttachmentBuilder<"scalp">;
  readonly brows: (read: ReturnType<typeof prepareHumanBrowAppearance>) => readonly IHumanBrowSet[];
  readonly lashes: (read: ReturnType<typeof prepareHumanEyelashes>) => {
    readonly value: readonly IHumanLashSet[];
    readonly diagnostics: readonly IHumanLashDiagnostic[];
  };
} {
  const issues: IAutoMovieHumanError[] = [];
  const choices = readHumanAttachmentSelection(appearance.attachments, "$.appearance.attachments", issues, factories);
  for (const { path, reason } of issues) findings.push({ path, reason });
  const seed = appearance.skin?.seed;
  const scalp = choices?.find(({ region }) => region === "scalp");
  const hair = scalp && factories?.attachments?.[scalp.factory];
  return {
    scalp: hair?.region === "scalp" ? hair : undefined,
    brows: (read) => {
      const sets: IHumanBrowSet[] = [];
      if (!appearance.browPair) return sets;
      for (const side of ["left", "right"] as const) {
        const source = appearance.browPair[side];
        const anatomical = (input = source) => read({ [side]: input }, findings, seed)[0];
        const choice = choices?.find((item) => item.region === "brow" && item.side === side);
        const builder = choice && factories?.attachments?.[choice.factory];
        const result = builder?.region === "brow"
          ? builder.prepare({ skin, source, seed, side, anatomical })
          : { part: anatomical(), findings: undefined };
        findings.push(...result.findings ?? []);
        let part = result.part;
        if (part && part.side !== side) {
          findings.push({ path: "browPair." + side, reason: "The brow belongs to the other side. Used the measured brow." });
          part = anatomical();
        }
        if (part) sets.push(part);
      }
      return sets;
    },
    lashes: (read) => {
      const value: IHumanLashSet[] = [];
      const diagnostics: IHumanLashDiagnostic[] = [];
      if (appearance.lashPair)
        for (const side of ["left", "right"] as const) {
          const source = appearance.lashPair[side];
          const anatomical = (input = source) => {
            const own = read({ [side]: input }, seed);
            if (!own.success) diagnostics.push(...own.diagnostics);
            return own.value[0];
          };
          const choice = choices?.find((item) => item.region === "lash" && item.side === side);
          const builder = choice && factories?.attachments?.[choice.factory];
          const result = builder?.region === "lash"
            ? builder.prepare({ skin, source, seed, side, anatomical })
            : { part: anatomical(), findings: undefined };
          findings.push(...result.findings ?? []);
          let part = result.part;
          if (part && part.side !== side) {
            findings.push({ path: "lashPair." + side, reason: "The lashes belong to the other lid. Used the measured lashes." });
            part = anatomical();
          }
          if (part) value.push(part);
        }
      return { value, diagnostics };
    },
  };
}
