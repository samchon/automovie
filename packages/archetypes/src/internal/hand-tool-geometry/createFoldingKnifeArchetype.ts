import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { FOLDING_KNIFE_SIZE } from "./FOLDING_KNIFE_SIZE";
import { FOLDING_KNIFE_UNITS } from "./FOLDING_KNIFE_UNITS";

type Dimension = AutoMovieArchetypeFoldingKnife.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** The turn at which the blade is open and its lock takes, in degrees. */
const OPEN: number = 180;

const STEEL: string = "#c9ccd0";
const SCALE: string = "#3b3430";

/** Half the blade's height and the slot between the scales, shares of the handle's width and the blade's thickness. */
const HALF: number = 0.35;
const SLOT: number = 1.2;

/** The pivot pin's radius and the back spacer's height, shares of the handle's width. */
const PIN: number = 0.1;
const SPACER: number = 0.12;

/** The ground edge's thickness as a share of the blade's. */
const EDGE: number = 0.04;

/**
 * The blade's sections from the pivot: how far along, where the spine and the
 * edge stand as shares of half its height, and whether the edge is ground.
 */
const BLADE = [
  { along: 0, spine: 1, edge: -1, ground: false },
  { along: 0.12, spine: 1, edge: -1, ground: false },
  { along: 0.16, spine: 1, edge: -1, ground: true },
  { along: 0.65, spine: 1, edge: -1, ground: true },
  { along: 0.87, spine: 0.55, edge: -0.75, ground: true },
  { along: 1, spine: 0.02, edge: -0.02, ground: true },
] as const;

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
  params: AutoMovieArchetypeFoldingKnife.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFoldingKnife.Affordance,
  Dimension
> {
  const blade = quantity<Dimension>("blade");
  const handle = quantity<Dimension>("handle");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const bladeThickness = quantity<Dimension>("bladeThickness");
  const stud = quantity<Dimension>("stud");
  const studRadius = quantity<Dimension>("studRadius");
  const half = scaled<Dimension>(HALF, width);
  const below = scaled<Dimension>(-0.5, width);
  const above = scaled<Dimension>(0.5, width);
  const slot = scaled<Dimension>(SLOT, bladeThickness);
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
    color: STEEL,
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
        // Each row divides one length or orders the sizes of one profile.
        constraints: [
          {
            terms: { handle: 1, setback: -1, blade: -1 },
            minimum: 0,
            reason: "The folded blade lies within the handle.",
          },
          {
            terms: { thickness: 1, bladeThickness: -SLOT },
            minimum: 0,
            reason: "Two scales close round the blade.",
          },
          {
            terms: { stud: 1, studRadius: -1, setback: -1 },
            minimum: 0,
            reason: "The open blade's stud stands before the handle.",
          },
          {
            terms: { width: HALF - PIN, studRadius: -2 },
            minimum: 0,
            reason: "The scales hold the pivot below the stud.",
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
          SCALE,
        ),
        density: MATERIAL_DENSITIES.epoxyGlassFibre,
      })),
      {
        ...boxPart<Dimension>("spacer", slot, scaled(SPACER, width), handle, SCALE),
        density: MATERIAL_DENSITIES.steel,
      },
      {
        // Along local Y from the pivot to the point, its spine toward local +Z.
        id: "blade",
        shape: {
          type: "loft",
          outer: BLADE.map(({ along, spine, edge, ground }) => {
            const back = scaled<Dimension>(0.5, bladeThickness);
            const front = scaled<Dimension>(ground ? 0.5 * EDGE : 0.5, bladeThickness);
            const y = scaled<Dimension>(along, blade);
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
        color: STEEL,
        density: MATERIAL_DENSITIES.steel,
      },
      crosswise("pin", scaled(PIN, width), scaled(0.5, thickness), 0, pivot),
      crosswise(
        "stud",
        studRadius,
        scaled(0.65, thickness),
        half,
        difference(pivot, stud),
      ),
    ],
    connections: [
      ...sides.map(([id, side]) =>
        placeAt<Dimension>(
          id,
          { x: scaled(0.5 * side, sum(slot, scale)) },
          undefined,
          { y: -90 },
        ),
      ),
      placeAt<Dimension>("spacer", { y: below }, { y: "min", z: "min" }),
      placeAt<Dimension>("blade", { z: pivot }, undefined, { x: -90 }),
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
        kind: "button",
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
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: below, z: scaled(0.5, handle) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: handle,
      },
      {
        id: "tip",
        kind: "socket",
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
