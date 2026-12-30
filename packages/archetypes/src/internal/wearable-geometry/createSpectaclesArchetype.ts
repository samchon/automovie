import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { SPECTACLES_COLORS } from "./SPECTACLES_COLORS";
import { SPECTACLES_OPACITIES } from "./SPECTACLES_OPACITIES";
import { drawSpectacles } from "./drawSpectacles";

type Dimension = AutoMovieArchetypeSpectacles.Dimension;
type Affordance = AutoMovieArchetypeSpectacles.Affordance;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** A polished acetate frame, coated lenses and silicone pads. Estimated. */
const FINISH = { frame: 0.25, lens: 0.05, pads: 0.5 } as const;

/**
 * The two sides. `back` is how many thicknesses behind the front each hinge
 * stands: the left temple folds first and the right one lies behind it.
 */
const SIDES = [
  {
    sign: 1,
    back: 0.5,
    rim: "leftRim",
    lens: "lensLeft",
    pad: "leftNosePad",
    end: "leftTempleEnd",
    temple: "leftTemple",
    hinge: "leftTemple",
    rimSite: "leftRimGrip",
    templeSite: "leftTempleGrip",
    tipSite: "leftTempleTip",
  },
  {
    sign: -1,
    back: 1.5,
    rim: "rightRim",
    lens: "lensRight",
    pad: "rightNosePad",
    end: "rightTempleEnd",
    temple: "rightTemple",
    hinge: "rightTemple",
    rimSite: "rightRimGrip",
    templeSite: "rightTempleGrip",
    tipSite: "rightTempleTip",
  },
] as const;

/**
 * Spectacles standing on their rims' lower edge, the front at Z zero and a
 * hinged temple back from each end of it.
 *
 * Each temple runs straight to its bend and then falls to its tip behind the
 * ear. The bend also lets a folded temple pass under the hinge of the
 * other side.
 */
export function createSpectaclesArchetype(
  { colors: chosen, opacities: clear, ...params }: AutoMovieArchetypeSpectacles.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = quantity("width");
  const height = quantity("height");
  const depth = quantity("depth");
  const thickness = quantity("thickness");
  const bridge = quantity("bridge");
  const colors = { ...SPECTACLES_COLORS[params.style], ...chosen };
  const opacities = { ...SPECTACLES_OPACITIES[params.style], ...clear };
  const halfHeight = scaled(0.5, height);
  const half = scaled(0.5, thickness);
  const halfBridge = scaled(0.5, bridge);
  const halfRim = scaled(0.25, difference(width, bridge));
  const rimCentre = sum(halfBridge, halfRim);
  const side = difference(scaled(0.5, width), half);
  const line = quantity("templeHeight");
  const tip = quantity("tipHeight");
  const rimOutline = pane(halfRim, halfHeight, thickness);
  const lensOutline = pane(
    difference(halfRim, thickness),
    scaled(0.5, quantity("lensHeight")),
    thickness,
  );
  const front = (sign: 1 | -1): Node<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { x: scaled(sign, rimCentre), y: halfHeight, z: half },
  });
  return {
    type: "model",
    id: params.id ?? "wearable",
    location: params.location,
    name: "spectacles",
    draw: drawSpectacles(params, seed),
    parts: [
      ...SIDES.flatMap(
        ({ sign, back, rim, lens, pad, end, temple }) =>
          [
            {
              id: rim,
              shape: {
                type: "extrusion",
                outer: rimOutline,
                holes: [lensOutline],
                depth: thickness,
              },
              color: colors.frame,
              roughness: FINISH.frame,
              surface: "plastic",
            },
            {
              id: lens,
              shape: { type: "extrusion", outer: lensOutline, depth: half },
              color: colors.lens,
              roughness: FINISH.lens,
              opacity: opacities.lens,
            },
            {
              id: pad,
              shape: {
                type: "ellipsoid",
                radii: { x: half, y: scaled(0.5, quantity("padHeight")), z: half },
              },
              color: colors.pads,
              roughness: FINISH.pads,
              opacity: opacities.pads,
            },
            {
              id: end,
              shape: {
                type: "strut",
                radius: half,
                from: {
                  part: null,
                  offset: { x: scaled(sign, side), y: line },
                },
                to: {
                  part: null,
                  offset: {
                    x: scaled(sign, side),
                    y: line,
                    z: scaled(scaled<never>(-1, back), thickness),
                  },
                },
              },
              color: colors.frame,
              roughness: FINISH.frame,
            },
            {
              id: temple,
              shape: {
                type: "loft",
                outer: [
                  { z: scaled(scaled<never>(-1, back), thickness), y: line },
                  { z: scaled(-1, quantity("templeBend")), y: line },
                  { z: scaled(-1, depth), y: tip },
                ].map(({ z, y }) =>
                  chamferedSection("xy", z, half, half, quantity("templeCut"), {
                    x: scaled(sign, side),
                    other: y,
                  }),
                ),
              },
              color: colors.frame,
              roughness: FINISH.frame,
              surface: "plastic",
            },
          ] satisfies Node<IAutoMovieModelElement>[],
      ),
      {
        id: "bridge",
        shape: {
          type: "strut",
          radius: half,
          from: {
            part: null,
            offset: { x: halfBridge, y: halfHeight, z: half },
          },
          to: {
            part: null,
            offset: { x: scaled(-1, halfBridge), y: halfHeight, z: half },
          },
        },
        color: colors.frame,
        roughness: FINISH.frame,
        surface: "plastic",
      },
    ],
    connections: SIDES.flatMap(
      ({ sign, rim, lens, pad }): Node<IAutoMovieModelConnection>[] => [
        { parent: front(sign), child: { part: rim } },
        { parent: front(sign), child: { part: lens } },
        {
          parent: {
            part: null,
            offset: {
              x: scaled(sign, sum(halfBridge, half)),
              y: quantity("noseHeight"),
              z: scaled(-1, half),
            },
          },
          child: { part: pad },
        },
      ],
    ),
    relations: [
      { type: "above", things: ["leftTemple", "rightTemple"] },
      // Folded alone, each temple passes the other side's hinge and temple.
      {
        type: "apart",
        things: ["leftTemple"],
        from: ["rightTempleEnd", "rightTemple"],
      },
      {
        type: "apart",
        things: ["rightTemple"],
        from: ["leftTempleEnd", "leftTemple"],
      },
    ],
    joints: SIDES.map(
      ({ sign, back, temple, hinge }): Node<
        IAutoMovieModelJoint<Affordance>
      > => ({
        id: hinge,
        kind: "hinge",
        at: {
          part: null,
          offset: {
            x: scaled(sign, side),
            y: line,
            z: scaled(scaled<never>(-1, back), thickness),
          },
          facing: {
            out: { x: 0, y: sign, z: 0 },
            along: { x: 0, y: 0, z: -1 },
          },
        },
        travel: 90,
        carries: [temple],
        rides: null,
      }),
    ),
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: halfHeight, z: half },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
      },
      {
        id: "wear",
        at: {
          part: null,
          offset: { y: quantity("noseHeight") },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "bridgePush",
        at: {
          part: null,
          offset: { y: halfHeight, z: thickness },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: bridge,
        depth: thickness,
      },
      ...SIDES.flatMap(
        ({
          sign,
          rim,
          temple,
          hinge,
          rimSite,
          templeSite,
          tipSite,
        }): Node<IAutoMovieModelSite<Affordance>>[] => {
          const arm = (
            id: Affordance,
            y: Amount,
            z: Amount,
          ): Node<IAutoMovieModelSite<Affordance>> => ({
            id,
            symmetry: "none",
            at: {
              part: temple,
              offset: { x: scaled(sign, side), y, z },
              facing: {
                out: { x: sign, y: 0, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
            aperture: thickness,
            rides: hinge,
          });
          return [
            {
              id: rimSite,
              symmetry: "none",
              at: {
                part: rim,
                align: { x: sign === 1 ? "max" : "min", y: "center" },
                axes: "model",
                facing: {
                  out: { x: sign, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              aperture: thickness,
            },
            arm(templeSite, line, scaled(-1, quantity("templeHold"))),
            arm(tipSite, tip, scaled(-1, depth)),
          ];
        },
      ),
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftRimGrip", "rightRimGrip"],
        ["leftTempleGrip", "rightTempleGrip"],
        ["leftTempleTip", "rightTempleTip"],
        ["leftTemple", "rightTemple"],
      ]),
    },
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

/** A rectangle with cut corners round the origin of an extrusion's plane. */
function pane(
  halfWidth: Amount,
  halfHeight: Amount,
  cut: Amount,
): Node<IAutoMovieModelOutlinePoint>[] {
  const x = difference(halfWidth, cut);
  const y = difference(halfHeight, cut);
  const minus = (value: Amount): Amount => scaled(-1, value);
  return [
    { x: minus(x), y: minus(halfHeight) },
    { x, y: minus(halfHeight) },
    { x: halfWidth, y: minus(y) },
    { x: halfWidth, y },
    { x, y: halfHeight },
    { x: minus(x), y: halfHeight },
    { x: minus(halfWidth), y },
    { x: minus(halfWidth), y: minus(y) },
  ];
}
