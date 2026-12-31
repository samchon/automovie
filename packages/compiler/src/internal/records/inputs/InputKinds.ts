import type { collectionKind } from "./collectionKind";

/** One admission shares slot identities only. Contents, lengths and prototypes may change. */
export type InputKinds = WeakMap<object, ReturnType<typeof collectionKind>>;
