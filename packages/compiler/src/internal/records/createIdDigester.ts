import type { IStore } from "./IStore";
import { digestContent } from "./digestContent";
import type { ICollection } from "./inputs/ICollection";

/** Defer even the empty digest until it is needed. Only the collection keeps its own ids. */
export function createIdDigester(): (collection: ICollection | undefined, trial?: IStore["activeTrial"]) => string {
  let none: string | undefined;
  return (collection, trial) => {
    if (!collection) {
      none ??= digestContent([], trial);
      return none;
    }
    if (collection.ids !== undefined) return collection.ids;
    const size = collection.members.size;
    trial?.debit("operations", size);
    trial?.debit("traversed", size * 8);
    const release = trial?.reserve(size * 8);
    try {
      collection.ids = digestContent([...collection.members.keys()], trial);
      return collection.ids;
    } finally {
      release?.();
    }
  };
}
