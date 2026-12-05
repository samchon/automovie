import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedProportionsLimbValues } from "./QuadrupedProportionsLimbValues";

import type { IQuadrupedBodyProfileProps } from "./IQuadrupedBodyProfileProps";
import type { IQuadrupedBodyProfileMeasures } from "./IQuadrupedBodyProfileMeasures";
import type { IQuadrupedBodyProfileConstruction } from "./IQuadrupedBodyProfileConstruction";

/**
 * Map one declared coarse shape into the quadruped's shared rigid-bar format.
 *
 * Shape dimensions are metres at their stated reference withers height. The
 * species adapter owns source provenance and any cross-cohort transfer. This
 * owner only performs the common geometry: circular girth, trigonometric
 * control projections, an exact withers apex, a head capsule of the requested
 * total axial length, and a distinct hip-to-rump run behind the trunk.
 * Directions are the initial authored conformation.
 * AutoMovieArchetypeQuadrupedBody owns the subsequent explicit neutral
 * connection to its parent solids; it does not change these reference
 * measurements or infer measured joint anatomy.
 * Parameter props: Reference shape, four controls per limb, authored construction,
 * colors and optional admitted instance height.
 * Returns: Fresh dimensionless body controls, with metre lateral inset for the
 * height.
 * For invalid dimensions, impossible
 * capsule/trunk extents, invalid construction ratios or unrepresentable
 * normalized output.
 */
export function QuadrupedBodyProfile(
  props: IQuadrupedBodyProfileProps,
): AutoMovieArchetypeQuadrupedBody.IBody {
  const m: IQuadrupedBodyProfileMeasures = props.measures;
  const c: IQuadrupedBodyProfileConstruction = props.construction;
  const h: number = m.withers;
  const height: number =
    props.withersHeight === undefined ? h : props.withersHeight;
  for (const value of [
    height,
    m.withers,
    m.girth,
    m.body,
    m.neck,
    m.neckRadius,
    m.head,
    m.headDiameter,
    m.tail,
    ...props.fore,
    ...props.hind,
    c.withersRadius,
    c.pelvisRun,
    c.tailRadius,
    ...c.barRadii,
  ])
    if (value <= 0)
      throw new RangeError(
        "Coarse quadruped lengths and radii must be positive",
      );
  if (
    props.fore.length !== 4 ||
    props.hind.length !== 4 ||
    c.barRadii.length !== 4 ||
    c.forePitch.length !== 4 ||
    c.hindPitch.length !== 4 ||
    c.withersRadius >= 1 ||
    c.pelvisRun >= 1 ||
    c.neckRootDrop < 0 ||
    c.neckRootDrop >= 1 - c.withersRadius ||
    c.inset < 0 ||
    c.inset >= 1 ||
    c.tailDock < 0 ||
    c.tailDock > 1 ||
    m.head <= m.headDiameter
  )
    throw new RangeError(
      "Coarse quadruped construction is outside its rigid-bar domain",
    );

  const barrel: number = m.girth / (2 * Math.PI);
  const trunk: number = (m.body * (1 - c.pelvisRun) - barrel) / h;
  const buttock: number = m.body / h;
  const neckPitch: number = c.neckPitch * AutoMovieArchetypeUnits.DEGREE;
  const headPitch: number = c.headPitch * AutoMovieArchetypeUnits.DEGREE;
  const headControl: number = m.head - m.headDiameter;
  const tailPitch: number = c.tailPitch * AutoMovieArchetypeUnits.DEGREE;
  const fore: QuadrupedProportionsLimbValues = [
    props.fore[0] / h,
    props.fore[1] / h,
    props.fore[2] / h,
    props.fore[3] / h,
  ];
  const hind: QuadrupedProportionsLimbValues = [
    props.hind[0] / h,
    props.hind[1] / h,
    props.hind[2] / h,
    props.hind[3] / h,
  ];
  const rise: number = (m.neck * Math.sin(neckPitch)) / h - c.neckRootDrop;
  const ahead: number = (m.neck * Math.cos(neckPitch)) / h;
  const drop: number = (headControl * Math.sin(headPitch)) / h;
  const muzzle: number = (headControl * Math.cos(headPitch)) / h;
  const neckRadius: number = m.neckRadius / h;
  const headRadius: number = m.headDiameter / h / 2;
  const tailDrop: number = (m.tail * Math.sin(tailPitch)) / h;
  const tailBack: number = (m.tail * Math.cos(tailPitch)) / h;
  const inset: number = (barrel / h) * c.inset * height;
  if (
    [barrel, ...fore, ...hind, trunk, buttock, neckRadius, headRadius].some(
      (value: number): boolean => value <= 0,
    )
  )
    throw new RangeError("Coarse quadruped controls must be positive");
  return {
    lengths: { fore, hind, trunk },
    stance: { fore: [...c.forePitch], hind: [...c.hindPitch] },
    back: 1 - c.withersRadius,
    buttock,
    withers: c.withersRadius,
    neck: { root: c.neckRootDrop, radius: neckRadius },
    head: {
      poll: { rise, ahead },
      nose: { drop, ahead: muzzle },
      radius: headRadius,
      mouth: 0,
    },
    tail: {
      radius: c.tailRadius,
      drop: tailDrop,
      back: tailBack,
      dock: c.tailDock,
    },
    bones: {
      upperLimb: c.barRadii[0],
      lowerLimb: c.barRadii[1],
      cannon: c.barRadii[2],
      pastern: c.barRadii[3],
    },
    // The circular girth: no body width or depth at the girth is read for these profiles.
    section: 1,
    track: { inset },
    colors: { ...props.colors },
  };
}
