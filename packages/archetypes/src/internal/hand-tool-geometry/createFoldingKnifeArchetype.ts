import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { FOLDING_KNIFE_COLORS } from "./FOLDING_KNIFE_COLORS";
import { FOLDING_KNIFE_LAWS } from "./FOLDING_KNIFE_LAWS";
import { FOLDING_KNIFE_SHAPE } from "./FOLDING_KNIFE_SHAPE";
import { FOLDING_KNIFE_SIZE } from "./FOLDING_KNIFE_SIZE";
import { FOLDING_KNIFE_UNITS } from "./FOLDING_KNIFE_UNITS";

/**
 * A folding knife, its handle along `+Z` from the butt and its blade folded back
 * into the slot between the scales, which opens up `+Y`. The blade opens half a
 * turn about the pivot, where a lock holds it until the channel `lockRelease` is
 * raised.
 *
 * Beside the stud and over the pivot the scales stand lower than the folded
 * spine by a stud's thickness, so the stud meets nothing on its way round.
 */
export function createFoldingKnifeArchetype(
  { colors: chosen, shape: shaped, ...params }: AutoMovieArchetypeFoldingKnife.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFoldingKnife.Affordance,
  Dimension
> {
  const colors = { ...FOLDING_KNIFE_COLORS, ...chosen };
  const shape = { ...FOLDING_KNIFE_SHAPE, ...shaped };
  const blade = quantity<Dimension>("blade");
  const handle = quantity<Dimension>("handle");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const bladeThickness = quantity<Dimension>("bladeThickness");
  const stud = quantity<Dimension>("stud");
  const studRadius = quantity<Dimension>("studRadius");
  const half = scaled<Dimension>(0.5, quantity("bladeWidth"));
  const below = scaled<Dimension>(-0.5, width);
  const above = scaled<Dimension>(0.5, width);
  const slot = quantity<Dimension>("slot");
  const scale = scaled<Dimension>(0.5, difference(thickness, slot));
  const pivot = difference<Dimension>(handle, quantity("setback"));
  const step = difference<Dimension>(half, scaled(2, studRadius));
  const notch = difference<Dimension>(pivot, sum(stud, scaled(2, studRadius)));
  const crosswise = (
    id: string,
    radius: Bind,
    reach: Bind,
    y: Bind,
    z: Bind,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    shape: {
      type: "strut",
      radius,
      from: { part: null, offset: { x: scaled(-1, reach), y, z } },
      to: { part: null, offset: { x: reach, y, z } },
    },
    color: colors.pivot,
    density: MATERIAL_DENSITIES.steel,
  });
  const upright = {
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
  } as const;
  const sides = [
    ["scaleLeft", 1],
    ["scaleRight", -1],
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "foldingKnife",
    name: "folding knife",
    draw: withReference<Dimension>(
      {
        family: "foldingKnife",
        units: FOLDING_KNIFE_UNITS,
        fixed: params,
        laws: FOLDING_KNIFE_LAWS,
        limits: authoredLimits<Dimension>(FOLDING_KNIFE_UNITS, {
          bladeWidth: "The blade has a width.",
          slot: "The blade folds into a slot.",
          pinRadius: "The blade turns on a pin.",
          spacerHeight: "A spacer holds the scales apart.",
          edgeThickness: "The edge has a thickness.",
          ricasso: "The blade is whole beside its pivot.",
          pointLength: "The blade closes to a point.",
          studStand: "A thumb finds the stud beside the handle.",
        }),
        // Each row divides one length or lets one part lie in another.
        constraints: [
          {
            terms: { handle: 1, setback: -1, blade: -1 },
            minimum: 0,
            reason: "The folded blade lies within the handle.",
          },
          {
            terms: { thickness: 1, slot: -1 },
            minimum: 0,
            reason: "Two scales close round the blade.",
          },
          {
            terms: { stud: 1, studRadius: -1, setback: -1 },
            minimum: 0,
            reason: "The open blade's stud stands before the handle.",
          },
          {
            terms: { bladeWidth: 0.5, pinRadius: -1, studRadius: -2 },
            minimum: 0,
            reason: "The scales hold the pivot below the stud.",
          },
          {
            terms: { slot: 1, bladeThickness: -1 },
            minimum: 0,
            reason: "The blade lies in its slot.",
          },
          {
            terms: { width: 0.5, bladeWidth: -0.5, spacerHeight: -1 },
            minimum: 0,
            reason: "The folded edge stands above the spacer.",
          },
          {
            terms: { slot: 1, edgeThickness: -1 },
            minimum: 0,
            reason: "The edge lies in its slot.",
          },
          {
            terms: { blade: 1, ricasso: difference<never>(-1, shape.grind), pointLength: -1 },
            minimum: 0,
            reason: "The ground blade runs between its ricasso and its point.",
          },
        ],
      },
      FOLDING_KNIFE_SIZE,
    ),
    parts: [
      ...sides.map(([id]) => ({
        // The outline's X along the handle, its Y up.
        ...extrudedPart<Dimension>(
          id,
          [
            { x: 0, y: below },
            { x: handle, y: below },
            { x: handle, y: step },
            { x: notch, y: step },
            { x: notch, y: above },
            { x: 0, y: above },
          ],
          scale,
          colors.handle,
        ),
        density: MATERIAL_DENSITIES.epoxyGlassFibre,
      })),
      {
        ...boxPart<Dimension>("spacer", slot, quantity("spacerHeight"), handle, colors.handle),
        density: MATERIAL_DENSITIES.steel,
      },
      {
        // Along local Y from the pivot to the point, its spine toward local +Z.
        id: "blade",
        shape: {
          type: "loft",
          outer: sectionsOf(shape).map((
            { ricasso, point, spine, edge, ground },
          ) => {
            const back = scaled<Dimension>(0.5, bladeThickness);
            const front = scaled<Dimension>(
              0.5,
              ground ? quantity("edgeThickness") : bladeThickness,
            );
            const y =
              ricasso === null
                ? difference<Dimension>(
                    blade,
                    scaled<Dimension>(difference<Dimension>(1, point), quantity("pointLength")),
                  )
                : scaled<Dimension>(ricasso, quantity("ricasso"));
            const low = scaled<Dimension>(edge, half);
            const high = scaled<Dimension>(spine, half);
            return [
              { x: scaled<Dimension>(-1, front), y, z: low },
              { x: front, y, z: low },
              { x: back, y, z: high },
              { x: scaled<Dimension>(-1, back), y, z: high },
            ];
          }),
        },
        color: colors.blade,
        density: MATERIAL_DENSITIES.steel,
      },
      crosswise("pin", quantity("pinRadius"), scaled(0.5, thickness), 0, pivot),
      crosswise(
        "stud",
        studRadius,
        sum(scaled(0.5, thickness), quantity("studStand")),
        half,
        difference(pivot, stud),
      ),
    ],
    connections: [
      ...sides.map(([id, side]) =>
        placeAt<Dimension>(
          id,
          { x: scaled(scaled<Dimension>(0.5, side), sum(slot, scale)) },
          undefined,
          { y: -90 },
        ),
      ),
      placeAt<Dimension>("spacer", { y: below }, { y: "min", z: "min" }),
      placeAt<Dimension>("blade", { z: pivot }, undefined, { x: -90 }),
    ],
    fits: [
      {
        parts: ["pin", "scaleLeft", "scaleRight", "blade"],
        depth: quantity("pinRadius"),
      },
      { parts: ["stud", "blade"], depth: studRadius },
    ],
    joints: [
      {
        id: "blade",
        kind: "hinge",
        at: {
          part: null,
          offset: { z: pivot },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: OPEN,
        carries: ["blade", "stud"],
      },
      {
        id: "stud",
        kind: "slider",
        axis: PRESSED,
        at: {
          part: "blade",
          align: { z: "max" },
          offset: { z: scaled(-1, stud) },
          ...upright,
        },
        carries: [],
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: below, z: scaled(0.5, handle) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
        length: handle,
      },
      {
        id: "tip",
        at: { part: "blade", align: { y: "max" }, ...upright },
      },
    ]),
    rig: {
      channels: [releaseChannel("lockRelease")],
      couplings: [
        {
          type: "sum",
          id: "bladeLock",
          terms: [{ coordinate: { of: "blade" }, factor: 1 }],
          range: { least: OPEN, most: OPEN },
          while: [
            { coordinate: { of: "blade" }, range: { least: OPEN, most: OPEN } },
            { coordinate: { of: "lockRelease" }, range: { least: 0, most: 0 } },
          ],
        },
      ],
    },
    physics: { mass: quantity("mass"), material: "steel" },
  };
}
type Dimension = AutoMovieArchetypeFoldingKnife.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The turn at which the blade is open and its lock takes, in degrees. */
const OPEN: number = 180;

/**
 * The blade's sections: how much of its ricasso and of its point's run lies before
 * each, where the spine and the edge stand as shares of half its width, and
 * whether the edge is ground.
 */
const sectionsOf = (shape: AutoMovieArchetypeFoldingKnife.IShape) => [
  { ricasso: 0, point: 0, spine: 1, edge: -1, ground: false },
  { ricasso: 1, point: 0, spine: 1, edge: -1, ground: false },
  { ricasso: sum<Dimension>(1, shape.grind), point: 0, spine: 1, edge: -1, ground: true },
  { ricasso: null, point: 0, spine: 1, edge: -1, ground: true },
  {
    ricasso: null,
    point: shape.shoulder,
    spine: shape.spine,
    edge: scaled<Dimension>(-1, shape.edge),
    ground: true,
  },
  {
    ricasso: null,
    point: 1,
    spine: sum<Dimension>(shape.tip, shape.blunt),
    edge: difference<Dimension>(shape.tip, shape.blunt),
    ground: true,
  },
];
