import type {
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionPickUpBinding,
} from "@automovie/interface";

/**
 * One demand for the authored fields of a pickup. The hand and requested
 * lift precede the custody test. The grip may never need a position along
 * the handle or an intended use. Keep live scene readers on the occurrence.
 */
export function preparePickUpRequest(
  context: IAutoMovieMotionPickUpBinding["context"],
  fields?: Set<string>,
): IAutoMovieMotionHumanPickUp.IParams {
  const source: IAutoMovieMotionHumanPickUp.IParams = context.params;
  function field<Key extends keyof IAutoMovieMotionHumanPickUp.IParams>(
    key: Key,
  ): () => IAutoMovieMotionHumanPickUp.IParams[Key] {
    let known: boolean = false;
    let value: IAutoMovieMotionHumanPickUp.IParams[Key];
    return () => {
      fields?.add(key);
      if (!known) {
        value = source[key];
        known = true;
      }
      return value;
    };
  }
  const hand = field("hand");
  const prop = field("prop");
  const lift = field("lift");
  const handle = field("handle");
  const along = field("along");
  const use = field("use");
  return {
    get hand() {
      const named = hand();
      if (named === undefined) fields?.add("dominance");
      return named;
    },
    get prop() {
      return prop();
    },
    get lift() {
      return lift();
    },
    get handle() {
      return handle();
    },
    get along() {
      return along();
    },
    get use() {
      return use();
    },
  };
}
