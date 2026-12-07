import {
  IAutoMovieClip,
  type IAutoMovieCoupleObjects,
} from "@automovie/interface";

import { compileAttach as compileAttachImplementation } from "../internal/shot-coupling/compileAttach";
import { coupleObjects as coupleObjectsImplementation } from "../internal/shot-coupling/coupleObjects";
import type { AutoMovieEngineFilmTypes } from "./AutoMovieEngineFilmTypes";

/** Attach and couple objects to their parents over a shot. */
export namespace AutoMovieEngineCoupling {
  /**
   * Bake a rigid child follow clip from a parent's posed bone.
   *
   * Sample parent FK in the rendered joint space and compose with the staged
   * or coupled parent frame. Parent scale is ignored. A parent without motion
   * uses the rest pose.
   *
   * Emit both endpoints of each shot-local coupling. The sequence reader
   * activates at the first key and holds the final key. Duration and fps must
   * be positive, with a safe advancing interval count.
   */
  export function compileAttach(
    props: AutoMovieEngineFilmTypes.ICompileAttachProps,
  ): IAutoMovieClip {
    return compileAttachImplementation(props);
  }

  /**
   * Bake staged mounts and explicit attachments in dependency order.
   *
   * An explicit attachment replaces the same child's mount. Bake parents
   * before riders, and report a cycle once without baking it. Validate mount
   * rigs and bones here.
   *
   * Only attachments emit handoff events. Order a child's clips by start and
   * suffix repeated attachment IDs.
   */
  export function coupleObjects(
    props: AutoMovieEngineFilmTypes.ICoupleObjectsProps,
  ): IAutoMovieCoupleObjects.IResult {
    return coupleObjectsImplementation(props);
  }
}
