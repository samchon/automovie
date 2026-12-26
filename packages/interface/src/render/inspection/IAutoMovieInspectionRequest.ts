import type { IAutoMovieSectionPlane } from "../../index";
import type { IAutoMovieInspectionColorAssignment } from "./IAutoMovieInspectionColorAssignment";
import type { IAutoMovieInspectionGrid } from "./IAutoMovieInspectionGrid";
import type { IAutoMovieInspectionPickPoint } from "./IAutoMovieInspectionPickPoint";
import type { IAutoMovieInspectionUnderlay } from "./IAutoMovieInspectionUnderlay";

/**
 * What one inspection picture shows of a scene: which objects and marks, under
 * which shade, which kinds of marks, which objects' travel, where it is cut,
 * which floor references it lays down and which points it reports on.
 *
 * Every member has a value. The request `parseInspectionRequest` returns when
 * nothing is asked changes nothing: every object, the `beauty` shade, no marks,
 * no cut, no floor reference and no picked point.
 */
export interface IAutoMovieInspectionRequest {
  /**
   * Path patterns of the objects and marks to draw, read by
   * `matchInspectionPath`. Empty draws every object and every mark of the asked
   * kinds.
   */
  parts: string[];

  /**
   * Path patterns of the objects and marks to leave out, applied after `parts`.
   * A mark whose anchor object is left out is left out too.
   */
  hide: string[];

  /**
   * Id of the pass the surfaces are drawn in, one of the subject's
   * `IAutoMovieInspectionPass` descriptions.
   */
  shade: string;

  /**
   * Settings of the passes by pass id, each in the text of a request, such as
   * `inverse:0.5,20` for `depth`. A pass without an entry has its defaults, and
   * only the settings of the drawn pass are read.
   */
  settings: Readonly<Record<string, string>>;

  /** Whether surfaces are drawn. False leaves the marks alone in the picture. */
  surface: boolean;

  /**
   * Kind patterns of the marks to draw, read by `matchInspectionPath` against
   * each mark's kind, such as `curve/section`, `defect` or `**`. Empty draws no
   * mark.
   */
  marks: string[];

  /**
   * Aspect above which a triangle is a sliver: its longest edge over the height
   * standing on that edge. The `defect/sliver` kind exists only while it is
   * set. Null measures no sliver.
   */
  sliver: number | null;

  /**
   * World-space half-space cut away from every drawn object, or null for no
   * cut.
   */
  section: IAutoMovieSectionPlane | null;

  /**
   * Path patterns of the layers that the `section` cuts into lines, each pattern
   * one layer. The lines lie in the plane, in one colour for each layer, and a
   * flagged point shows each place where the lines of two layers cross. They
   * need a `section` and no entry in `marks`. Empty draws none.
   */
  layers: string[];

  /** Whether marks are drawn over the surfaces that would hide them. */
  xray: boolean;

  /**
   * Width of mark lines in output pixels, in every renderer. A point is drawn
   * three widths across.
   */
  stroke: number;

  /**
   * Path patterns of the drawn objects and marks to label with their names.
   * Empty labels nothing.
   */
  label: string[];

  /**
   * Colours for one picture: each matched drawn object is shaded in its colour,
   * under the `beauty` and `clay` shades only, and each matched mark kind is
   * drawn in it instead of its default. A later entry wins over an earlier
   * one.
   */
  color: IAutoMovieInspectionColorAssignment[];

  /**
   * Path patterns of the objects whose travel is drawn as a trail, sampled by
   * `AutoMovieRenderInspection.sampleTrails` and drawn by
   * `AutoMovieRenderInspection.markTrails` as the `trail` and `trail/now`
   * kinds, which `marks` must also ask for. Empty samples none.
   */
  trail: string[];

  /**
   * Seconds sampled before and after the drawn second for a trail, a positive
   * duration; `AutoMovieRenderInspection.planTrailTimes` clips the window to
   * the subject's running time.
   *
   * @exclusiveMinimum 0
   */
  reach: number;

  /**
   * Trail samples per second, positive: one sample on each whole tick of the
   * subject's clock, and one at the drawn second.
   *
   * @exclusiveMinimum 0
   */
  ticks: number;

  /**
   * Metre grid on the stage floor, measured as the `grid`, `grid/axis` and
   * `grid/origin` kinds, which `marks` must also ask for; null measures no
   * grid.
   */
  grid: IAutoMovieInspectionGrid | null;

  /**
   * Reference image laid on the stage floor, one of the images the subject
   * supplies by name; null lays none.
   */
  underlay: IAutoMovieInspectionUnderlay | null;

  /**
   * Points of the picture to report what lies under, through
   * `AutoMovieRenderInspection.pick` on the delivered scene. They change
   * nothing drawn. Empty asks none.
   */
  pick: IAutoMovieInspectionPickPoint[];

  /**
   * Which drawn parts are tested against each other: `none`; `required`, those of
   * the layers that the subject states as required; `frame`, all at the drawn
   * second; `motion`, also between the frame before and this one. Absent: `frame` in
   * a capture, and `required` in the viewer and in the frames of a delivered film.
   */
  collisions?: "none" | "required" | "frame" | "motion";
}
