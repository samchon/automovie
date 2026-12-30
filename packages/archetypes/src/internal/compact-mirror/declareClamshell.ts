import type {
  IAutoMovieModelConnection,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CLAMSHELL_BUILD } from "./CLAMSHELL_BUILD";
import { COMPACT_MIRROR_COLORS } from "./COMPACT_MIRROR_COLORS";
import type { IClamshell } from "./IClamshell";

/**
 * Declare a round clamshell standing on its base, its hinge behind its `-Z`
 * edge, its lid opening upward and back, its mirror facing down when shut.
 *
 * The caller's dimensions `diameter` and `thickness` are the closed case. The
 * hinge stands behind the case, so that the lid's back edge clears the base.
 *
 * @param names The ids of the hinge, the base grip, the mirror face, the
 *   opening tab and, when the pan is a place, the pan.
 * @param made What the case is made to, over the stock build.
 * @param chosen What differs from its authored colors.
 * @returns The declared constraints, parts, connections, joint and sites.
 */
export function declareClamshell<Id extends string>(
  names: {
    hinge: Name<Id>;
    grip: Name<Id>;
    face: Name<Id>;
    tab: Name<Id>;
    pan?: Name<Id>;
  },
  made?: Partial<AutoMovieArchetypeCompactMirror.IClamshellBuild>,
  chosen?: Readonly<
    Partial<Record<AutoMovieArchetypeCompactMirror.ClamshellColored, string>>
  >,
): IClamshell<Id> {
  const { knuckle, ...build } = { ...CLAMSHELL_BUILD, ...made };
  const colors = { ...COMPACT_MIRROR_COLORS.clamshellCompact, ...chosen };
  const near = sum<never>(scaled<never>(0.5, knuckle.width), knuckle.play);
  const far = sum<never>(near, knuckle.width);
  const diameter = quantity<Dimension>("diameter");
  const thickness = quantity<Dimension>("thickness");
  const radius = scaled(0.5, diameter);
  const half = scaled(0.5, thickness);
  // The middle of the lower half's height.
  const quarter = scaled(0.25, thickness);
  const chamfer = scaled(build.chamfer, thickness);
  const inner = difference<Dimension>(radius, scaled(2, chamfer));
  const insideRadius = difference<Dimension>(radius, scaled(3, chamfer));
  const insideWidth = scaled(2, insideRadius);
  const axisZ = scaled(
    -1,
    sum<Dimension>(radius, scaled(knuckle.behind, chamfer)),
  );
  const leafFront = scaled(difference<never>(knuckle.leaf, 1), radius);
  const tabWidth = scaled(build.tab, diameter);
  const knuckles: readonly {
    readonly id: "hingeLeft" | "hingeRight" | "hingeLid";
    readonly from: Bind;
    readonly to: Bind;
    readonly leafFoot: Bind;
  }[] = [
    {
      id: "hingeLeft",
      from: scaled(near, radius),
      to: scaled(far, radius),
      leafFoot: difference(half, chamfer),
    },
    {
      id: "hingeRight",
      from: scaled(scaled<never>(-1, far), radius),
      to: scaled(scaled<never>(-1, near), radius),
      leafFoot: difference(half, chamfer),
    },
    {
      id: "hingeLid",
      from: scaled(scaled<never>(0.5, scaled<never>(-1, knuckle.width)), radius),
      to: scaled(scaled<never>(0.5, knuckle.width), radius),
      leafFoot: half,
    },
  ];
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    {
      terms: {
        thickness: scaled<never>(2, build.chamfer),
        diameter: scaled<never>(-0.5, knuckle.leaf),
      },
      minimum: 0,
      reason: "The case's wall holds the hinge.",
    },
    {
      terms: { diameter: 0.5, thickness: scaled<never>(-3, build.chamfer) },
      minimum: 0,
      reason: "The rim leaves a mirror inside it.",
    },
  ];
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "baseFloor",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: difference(radius, chamfer) },
          { y: chamfer, outer: radius },
          { y: quarter, outer: radius },
        ],
      },
      color: colors.case,
      roughness: SURFACE_ROUGHNESS.lacquer,
      surface: "plastic",
    },
    {
      id: "baseRim",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius, inner },
          { y: quarter, outer: radius, inner },
        ],
      },
      color: colors.case,
      roughness: SURFACE_ROUGHNESS.lacquer,
      surface: "plastic",
    },
    {
      id: "pan",
      shape: {
        type: "cylinder",
        radius: insideRadius,
        height: scaled(build.pan, thickness),
      },
      color: colors.pan,
      roughness: SURFACE_ROUGHNESS.bareCard,
      surface: "plastic",
    },
    ...knuckles.map<Node<IAutoMovieModelElement>>(({ id, from, to }) => ({
      id,
      shape: {
        type: "strut",
        radius: chamfer,
        from: { part: null, offset: { x: from, y: half, z: axisZ } },
        to: { part: null, offset: { x: to, y: half, z: axisZ } },
      },
      color: colors.case,
      roughness: SURFACE_ROUGHNESS.lacquer,
      surface: "plastic",
    })),
    ...knuckles.map<Node<IAutoMovieModelElement>>(({ id, from, to }) => ({
      id: `${id}Leaf`,
      shape: {
        type: "box",
        width: difference(to, from),
        height: chamfer,
        depth: difference(leafFront, axisZ),
      },
      color: colors.case,
      roughness: SURFACE_ROUGHNESS.lacquer,
      surface: "plastic",
    })),
    {
      id: "lidRim",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius, inner },
          { y: quarter, outer: radius, inner },
        ],
      },
      color: colors.case,
      roughness: SURFACE_ROUGHNESS.lacquer,
      surface: "plastic",
    },
    {
      id: "lidCover",
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius },
          { y: difference(quarter, chamfer), outer: radius },
          { y: quarter, outer: difference(radius, chamfer) },
        ],
      },
      color: colors.case,
      roughness: SURFACE_ROUGHNESS.lacquer,
      surface: "plastic",
    },
    {
      id: "mirror",
      shape: {
        type: "cylinder",
        radius: insideRadius,
        height: scaled(build.glass, thickness),
      },
      color: colors.glass,
      roughness: 0,
      surface: "glass",
      drawn: true,
    },
    {
      id: "tab",
      shape: {
        type: "box",
        width: tabWidth,
        height: quarter,
        depth: scaled(build.tabDepth, thickness),
      },
      color: colors.case,
      roughness: SURFACE_ROUGHNESS.lacquer,
      surface: "plastic",
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "baseFloor", align: { y: "min" } } },
    {
      parent: { part: "baseFloor", align: { y: "max" } },
      child: { part: "baseRim", align: { y: "min" } },
    },
    {
      parent: { part: "baseFloor", align: { y: "max" } },
      child: { part: "pan", align: { y: "min" } },
    },
    ...knuckles.map<Node<IAutoMovieModelConnection>>(
      ({ id, from, leafFoot }) => ({
        parent: { part: null, offset: { x: from, y: leafFoot, z: axisZ } },
        child: {
          part: `${id}Leaf`,
          align: { x: "min", y: "min", z: "min" },
        },
      }),
    ),
    {
      parent: { part: "baseRim", align: { y: "max" } },
      child: { part: "lidRim", align: { y: "min" } },
    },
    {
      parent: { part: "lidRim", align: { y: "max" } },
      child: { part: "lidCover", align: { y: "min" } },
    },
    {
      parent: { part: "lidCover", align: { y: "min" } },
      child: { part: "mirror", align: { y: "max" } },
    },
    {
      parent: {
        part: "lidRim",
        align: { y: "max", z: "max" },
        offset: { z: scaled(scaled<never>(-1, build.tabRoot), radius) },
      },
      child: { part: "tab", align: { y: "max", z: "min" } },
    },
  ];
  const joints: Node<IAutoMovieModelJoint<Id>>[] = [
    {
      id: names.hinge,
      kind: "hinge",
      at: {
        part: null,
        offset: { y: half, z: axisZ },
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: build.opening,
      carries: [
        "lidRim",
        "lidCover",
        "mirror",
        "tab",
        "hingeLid",
        "hingeLidLeaf",
      ],
      rides: null,
    },
  ];
  const sites: Node<IAutoMovieModelSite<Id>>[] = [
    {
      // Held from below across the base, clear of the pan and the lid.
      id: names.grip,
      symmetry: "half",
      at: {
        part: "baseFloor",
        align: { y: "max" },
        axes: "model",
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      aperture: diameter,
    },
    {
      id: names.face,
      at: {
        part: "mirror",
        align: { y: "min" },
        axes: "model",
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: insideWidth,
      depth: insideWidth,
    },
    {
      id: names.tab,
      symmetry: "none",
      at: {
        part: "tab",
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: quarter,
      length: tabWidth,
    },
    ...(names.pan !== undefined
      ? [
          {
            id: names.pan,
            at: { part: "pan", align: { y: "max" } },
            width: insideWidth,
            depth: insideWidth,
          } satisfies Node<IAutoMovieModelSite<Id>>,
        ]
      : []),
  ];
  const fits: Node<IAutoMovieModelFit>[] = [
    ...knuckles.map<Node<IAutoMovieModelFit>>(({ id }) => ({
      parts: [id, `${id}Leaf`],
      depth: chamfer,
    })),
    {
      parts: ["baseRim", "hingeLeftLeaf", "hingeRightLeaf"],
      depth: scaled(knuckle.leaf, radius),
    },
    { parts: ["lidRim", "hingeLidLeaf"], depth: scaled(knuckle.leaf, radius) },
    { parts: ["lidRim", "tab"], depth: scaled(build.tabRoot, radius) },
  ];
  return { constraints, parts, connections, joints, fits, sites };
}
type Dimension = "diameter" | "thickness";
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

type Name<Id> = IAutoMovieModelDeclaration.IBind<Id, Dimension>;
