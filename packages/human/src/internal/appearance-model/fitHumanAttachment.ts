import type { IAutoMovieHumanAppearance } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";

/**
 * A selected builder may fail independently of the other attachments.
 * Keep its measured result, including an empty one, for a single fallback.
 * Errors in the underlying measured construction still belong to that reader.
 */
export function fitHumanAttachment<K extends keyof IAutoMovieHumanPartFactories.IAttachmentParts>(
  choice: IAutoMovieHumanAppearance.IAttachment,
  builder: IAutoMovieHumanPartFactories.IAttachmentBuilder<K>,
  input: IAutoMovieHumanPartFactories.IAttachmentInput<K>,
  findings: IHumanAppearanceFinding[],
  path: string,
  reject: (part: IAutoMovieHumanPartFactories.IAttachmentParts[K]) => string | undefined,
): IAutoMovieHumanPartFactories.IAttachmentParts[K] {
  type Part = IAutoMovieHumanPartFactories.IAttachmentParts[K];
  let original: { part: Part } | undefined;
  let measuring = false;
  const anatomical: IAutoMovieHumanPartFactories.IAttachmentInput<K>["anatomical"] = (source = input.source) => {
    if (source !== input.source) return input.anatomical(source);
    if (!original) {
      measuring = true;
      original = { part: input.anatomical() };
      measuring = false;
    }
    return original.part;
  };
  let reason: string | undefined;
  try {
    const result = builder.prepare({ ...input, anatomical });
    findings.push(...result.findings ?? []);
    reason = reject(result.part);
    if (!reason) return result.part;
  } catch (error) {
    if (measuring || !(error instanceof RangeError)) throw error;
    reason = `Preparation failed. ${error.message}`;
  }
  findings.push({
    path,
    reason: `${choice.factory}@${choice.revision} on ${path}. ${reason} Used the measured attachment.`,
  });
  return anatomical();
}
