import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadEarRidge,
} from "@automovie/interface";

import { humanHeadEarRidgeOf } from "../internal/head/head-ear-ridge/humanHeadEarRidgeOf";
import { humanHeadEarRidgePort } from "../internal/head/head-ear-ridge/humanHeadEarRidgePort";

/**
 * An ear ridge swept on its own anatomical path. A curved helix or crural
 * branch is not represented by a straight long dome. Source points and section
 * widths remain the modeler's inputs. Unbranched paths use the engine's
 * minimally transported planes. Each crural fork borrows its parent's complete
 * section and uses that normal's projected frame while its common coordinate
 * jet turns into the branch's remaining path.
 *
 * @evidence contracts/common.md#principled-implementation Sweeps native sections on named paths; a complete original fork owns each crural attachment's scalar family, coordinate2 and frame, independently of final Boolean joins.
 * @evidence contracts/common.md#clear-and-simple-design One view builder serves helix, antihelix and the two separate crura.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses source landmarks only, with no mesh/ray observation, parent-foot move or individual fit.
 * @evidence contracts/common.md#meaningful-documentation Separates path, section dimensions, frame ownership and the unverified joins.
 * @evidence contracts/performance.md#efficient-algorithms Cumulative chords and three coordinate-source preparations are linear in path knots. An unbound minimal axis independently prepares its own coordinate splines and retains its transport-step query cost; a bound axis reads the admitted coordinates.
 * @evidence contracts/performance.md#reuse-equivalent-work Both supporting outline pairs share stations and the same engine axis.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns the view and prepared axis; no figure survives globally.
 */
export namespace AutoMovieHumanHeadEarRidge {
  /**
   * Draw one closed ridge, calibration mm, capped at both path ends.
   *
   * @param name Unique anatomical ridge name.
   * @param path Original anatomical path points, world calibration mm.
   * @param normal Initial chart normal for an unbound path.
   * @param height Positive normal relief half extent, calibration mm.
   * @param width Positive transverse half extent, calibration mm.
   * @param ports Named own ports or complete original parent ports.
   * @returns Original view together with its coordinate sources.
   * @evidence contracts/common.md#principled-implementation Named path points remain source knots; a borrowed fork supplies whole native support/fullness and available physical scalar2 with its original coordinate2 and section plane.
   * @evidence contracts/common.md#clear-and-simple-design Returns only a view, leaving merge and diff to the head tree.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not turn a failed join into a relocation or a compensating width.
   * @evidence contracts/common.md#meaningful-documentation States units, cap behavior and engine ownership of the loft.
   * @evidence contracts/performance.md#efficient-algorithms Source construction is linear in path points; an unbound minimal axis also prepares its own splines, while bound frame queries retain three admitted-outline lookup costs and fixed vector work.
   * @evidence contracts/performance.md#reuse-equivalent-work One station list supplies all source curves.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Retains only the returned source view and its axis knots.
   */
  export function of(
    name: string,
    path: ReadonlyArray<AutoMovieVector3Tuple>,
    normal: AutoMovieVector3Tuple,
    height: number,
    width: number,
    ports: IAutoMovieHumanHeadEarRidge.IPorts | undefined = undefined,
  ): IAutoMovieHumanHeadEarRidge.IRidge {
    return humanHeadEarRidgeOf(name, path, normal, height, width, ports);
  }

  /**
   * Publish one complete regular fork from the identical authored ridge.
   *
   * @param owner The identical original ridge and coordinate sources.
   * @param site Named regular fork station.
   * @returns Whole native family, frame and actual available derivatives.
   * @evidence contracts/common.md#principled-implementation Retains the whole native source, effective quarter laws, actual frame, source-coordinate2 and available scalar2 at one named regular station.
   * @evidence contracts/common.md#clear-and-simple-design Both branches borrow this one port rather than independently preparing a fork.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Reads no emitted mesh and invents no missing minimal-transport frame jet; whole-phase geometry is retained with its author.
   * @evidence contracts/common.md#meaningful-documentation Every length and station uses calibration mm; phase and physical derivatives remain distinct.
   * @evidence contracts/performance.md#efficient-algorithms A linear site lookup and original scalar admission precede fixed-count scalar/coordinate queries at their knot-search costs and one actual-axis query at its owner's cost.
   * @evidence contracts/performance.md#reuse-equivalent-work The returned complete field and original ridge serve both crura.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The composition owns the port and parent; no registry or global identity cache exists.
   */
  export function port(
    owner: IAutoMovieHumanHeadEarRidge.IRidge,
    site: string,
  ): IAutoMovieHumanHeadEarRidge.IPort {
    return humanHeadEarRidgePort(owner, site);
  }
}
