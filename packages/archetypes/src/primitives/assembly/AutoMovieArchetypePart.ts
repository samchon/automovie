import type {
  IAutoMovieCompilerLocation,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBall,
  IAutoMoviePartCoat,
  IAutoMoviePartCopy,
  IAutoMoviePartFixed,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartGround,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartMount,
  IAutoMoviePartRef,
  IAutoMoviePartSeam,
  IAutoMoviePartSeamPolicy,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declarePartAssemble } from "../../internal/primitives/part/declarePartAssemble";
import { declarePartAttach } from "../../internal/primitives/part/declarePartAttach";
import { declarePartBall } from "../../internal/primitives/part/declarePartBall";
import { declarePartCoat } from "../../internal/primitives/part/declarePartCoat";
import { declarePartCourse } from "../../internal/primitives/part/declarePartCourse";
import { declarePartFixed } from "../../internal/primitives/part/declarePartFixed";
import { declarePartFrame } from "../../internal/primitives/part/declarePartFrame";
import { declarePartGround } from "../../internal/primitives/part/declarePartGround";
import { declarePartHinge } from "../../internal/primitives/part/declarePartHinge";
import { declarePartLeaf } from "../../internal/primitives/part/declarePartLeaf";
import { declarePartModel } from "../../internal/primitives/part/declarePartModel";
import { declarePartRef } from "../../internal/primitives/part/declarePartRef";
import { declarePartRepeat } from "../../internal/primitives/part/declarePartRepeat";
import { declarePartSeam } from "../../internal/primitives/part/declarePartSeam";
import { declarePartSlide } from "../../internal/primitives/part/declarePartSlide";
import { declarePartSlot } from "../../internal/primitives/part/declarePartSlot";
import { declarePartSupplied } from "../../internal/primitives/part/declarePartSupplied";
import { declarePartUse } from "../../internal/primitives/part/declarePartUse";

/**
 * Pure declaration constructors for reusable rigid and articulated parts.
 *
 * Every function constructs plain immutable data without evaluating geometry,
 * mass, clearances or placements.
 */
export namespace AutoMovieArchetypePart {
  /** Declare a primitive solid or drawn-only leaf part with local ports. */
  export function leaf(input: Omit<IAutoMoviePartLeaf, "type">): IAutoMoviePartLeaf {
    return declarePartLeaf(input);
  }

  /** Declare an empty coordinate frame with local ports and optional sites. */
  export function frame(
    ports: IAutoMoviePartFrameOnly["ports"],
    sites?: IAutoMoviePartFrameOnly["sites"],
  ): IAutoMoviePartFrameOnly {
    return declarePartFrame(ports, sites);
  }

  /** Declare an imported part binding local ports to links of a decoded source. */
  export function supplied(input: Omit<IAutoMoviePartImport, "type">): IAutoMoviePartImport {
    return declarePartSupplied(input);
  }

  /** Instantiate an inline part or registered part-model reference with optional overrides. */
  export function use(
    part: IAutoMoviePartUse["part"],
    options?: Omit<IAutoMoviePartUse, "part">,
  ): IAutoMoviePartUse {
    return declarePartUse(part, options);
  }

  /**
   * Stand one use in several keyed copies.
   *
   * The given use stays as it was. The copies replace any that it had, so to repeat what is
   * repeated already, put it into an assembly and repeat that.
   */
  export function repeat(
    use: IAutoMoviePartUse,
    copies: readonly IAutoMoviePartCopy[],
  ): IAutoMoviePartUse {
    return declarePartRepeat(use, copies);
  }

  /**
   * Repeat one use along a geometric course.
   *
   * For end-to-end linked copies, set `sharedEnds: true` on an open path with turns enabled,
   * give a positive `link` strictly shorter than the path, state `count` explicitly, omit
   * `spacing` or set it equal to `link`, and leave travel open. Available travel in metres is
   * the path length minus `(count - 1) * link` and must be nonnegative; zero permits no travel.
   * Each link keeps its straight length through bends. To move links, drive the first rear pin
   * within available travel: a finite nonzero `travels.step` advances one link per signed step,
   * while `"distance"` advances one metre per coordinate unit. Verify pin alignment, neighbor
   * clearance and attachment positions through bends, at both stops and on return.
   *
   * For independent travel, `"distance"` advances one metre per coordinate unit and requires
   * nonzero chords, including straight returns. A finite nonzero `travels.step` advances one
   * pitch on an oval or path, or one place on a line or circle; a negative step reverses travel,
   * and a circle requires a numeric step. Use `count` alone or a `most`/`least` bound for even
   * division on an oval or closed path, and numeric `spacing` for fixed pitch. With `closed: true`
   * on a line or open path, skip any unused tail; the straight return takes one numeric step or
   * its chord length under `"distance"`. Verify displacement after changing course length or
   * count, the last copy across the wrap or straight return, and both signs of a numeric step.
   */
  export function course(
    use: IAutoMoviePartUse,
    course: IAutoMoviePartUse["course"],
  ): IAutoMoviePartUse {
    return declarePartCourse(use, course);
  }

  /** Address one named export on a direct child occurrence, optionally scoped by copy key. */
  export function ref(use: string, name: string, key?: string): IAutoMoviePartRef {
    return declarePartRef(use, name, key);
  }

  /** Declare a permanent rigid join aligning two ports with zero relative motion. */
  export function fixed(
    from: IAutoMoviePartRef,
    to: IAutoMoviePartRef,
    options?: Pick<IAutoMoviePartFixed, "when">,
  ): IAutoMoviePartFixed {
    return declarePartFixed(from, to, options);
  }

  /**
   * Declare a rotational hinge about port `+Y` with limits in degrees or `"endless"`.
   */
  export function hinge(
    from: IAutoMoviePartRef,
    to: IAutoMoviePartRef,
    range: IAutoMoviePartAxis["range"],
    options?: Pick<IAutoMoviePartAxis, "home" | "drive" | "stops" | "when">,
  ): IAutoMoviePartAxis {
    return declarePartHinge(from, to, range, options);
  }

  /**
   * Declare a linear slide along port `+Y` with finite closed limits in metres.
   */
  export function slide(
    from: IAutoMoviePartRef,
    to: IAutoMoviePartRef,
    range: Exclude<IAutoMoviePartAxis["range"], "endless">,
    options?: Pick<IAutoMoviePartAxis, "home" | "drive" | "stops" | "when">,
  ): IAutoMoviePartAxis {
    return declarePartSlide(from, to, range, options);
  }

  /** Declare a three-freedom swing-and-twist ball joint between two part ports. */
  export function ball(
    from: IAutoMoviePartRef,
    to: IAutoMoviePartRef,
    input: Omit<IAutoMoviePartBall, "type" | "from" | "to">,
  ): IAutoMoviePartBall {
    return declarePartBall(from, to, input);
  }

  /** Compose named child part occurrences, structural joins and explicit public exports. */
  export function assemble(input: Omit<IAutoMoviePartAssembly, "type">): IAutoMoviePartAssembly {
    return declarePartAssemble(input);
  }

  /** Declare a visual surface-join request between two exported boundaries. */
  export function seam(
    a: IAutoMoviePartRef,
    b: IAutoMoviePartRef,
    policy: IAutoMoviePartSeamPolicy,
    options?: Pick<IAutoMoviePartSeam, "when">,
  ): IAutoMoviePartSeam {
    return declarePartSeam(a, b, policy, options);
  }

  /** Register a root part occurrence as a top-level `"part-model"` declaration. */
  export function model(
    id: string,
    root: IAutoMoviePartUse,
    location?: IAutoMovieCompilerLocation,
  ): IAutoMoviePartModel {
    return declarePartModel(id, root, location);
  }

  /** Add a receiver demand while preserving earlier constraints and their name maps. */
  export function slot(input?: IAutoMoviePartSlot, receiver?: IAutoMoviePartSlot.IDemand): IAutoMoviePartSlot {
    return declarePartSlot(input, receiver);
  }

  /** Normalize a colour swatch or partial appearance into one occurrence coat. */
  export function coat(input: string | IAutoMoviePartCoat): IAutoMoviePartCoat {
    return declarePartCoat(input);
  }

  /** State one rigid rest mount on a separately declared carrier, with optional settling. */
  export function attach(input: IAutoMoviePartMount): IAutoMoviePartMount {
    return declarePartAttach(input);
  }

  /** State one floor-support and horizontal-origin law for the settled occurrence. */
  export function ground(input?: IAutoMoviePartGround): IAutoMoviePartGround {
    return declarePartGround(input);
  }
}
