import type { IObjectPart } from "./IObjectPart";

/** The pieces, moves, components and sites of several fragments of one object, taken together. */
export function joinObjects(
  ...fragments: readonly Partial<
    Pick<IObjectPart, "pieces" | "moves" | "components" | "sites">
  >[]
): Required<Pick<IObjectPart, "pieces" | "moves" | "components" | "sites">> {
  return {
    pieces: Object.assign({}, ...fragments.map((each) => each.pieces)),
    moves: Object.assign({}, ...fragments.map((each) => each.moves)),
    components: Object.assign({}, ...fragments.map((each) => each.components)),
    sites: Object.assign({}, ...fragments.map((each) => each.sites)),
  };
}
