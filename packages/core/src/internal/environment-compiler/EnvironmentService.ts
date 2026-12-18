import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "./IEnvironmentDraftContext";

/**
 * Computes one kind of content.
 *
 * It reads nothing but its arguments, because its result is shared by every
 * entry with an equal content and kept while that content is unchanged.
 *
 * @template Content The declaration that it reads.
 * @returns The draft, or `null` when a reported finding leaves none. A draft
 *   beside findings still gives the anchors that other entries are checked with.
 */
export type EnvironmentService<Content> = (
  content: Content,
  context: IEnvironmentDraftContext,
) => IEnvironmentDraft | null;
