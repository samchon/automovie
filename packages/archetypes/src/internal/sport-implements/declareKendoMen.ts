import type { AutoMovieArchetypeKendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { IKendoPiece } from "./IKendoPiece";
import { KENDO_ARMOUR_DENSITIES } from "./KENDO_ARMOUR_DENSITIES";
import { SPORT_COLORS } from "./SPORT_COLORS";
import { kendoPad } from "./kendoPad";

type Dimension = AutoMovieArchetypeKendoMen.Dimension;

const HANDS = [
  { name: "Left", side: 1 },
  { name: "Right", side: -1 },
] as const;

/**
 * The men: a padded shell over the head, a grille of level bars bent round the
 * face between two side bars and a middle one, a flap hinged at each side of the
 * shell that hangs over the shoulder, and the throat flap that hangs under the
 * lowest bar and swings about its own rear edge.
 *
 * @reference [FIK Regulations of Kendo Shiai and Shinpan](https://www.kendo.or.jp/wp/wp-content/uploads/2025/01/RevisionE-Regulations-of-Kendo-Shiai-and-Shinpan-20230726.pdf):
 *   struck target regions in Article 14
 */
export function declareKendoMen(
  params: AutoMovieArchetypeKendoMen.IParams,
): IKendoPiece<AutoMovieArchetypeKendoMen.Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.kendoMen, ...params.colors };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const pad = quantity<Dimension>("padThickness");
  const crown = quantity<Dimension>("crownHeight");
  const grilleHeight = quantity<Dimension>("grilleHeight");
  const bulge = quantity<Dimension>("grilleBulge");
  const bar = scaled(0.5, quantity<Dimension>("barDiameter"));
  const bars: number = params.bars ?? 14;
  // The shell's edge at the brow, which the grille, its bars and the shoulder
  // flaps start from.
  const brow = difference(height, crown);
  const chin = difference(brow, grilleHeight);
  // The grille stands out before the shell, so the shell's middle lies back.
  const middle = scaled(-0.5, bulge);
  const front = difference(scaled(0.5, depth), bar);
  const beside = difference(scaled(0.5, width), bar);
  const step = scaled(quotient<Dimension>(1, bars), grilleHeight);
  const padded = kendoPad(params, colors.pad);
  const metal = {
    color: colors.grille,
    density: params.densities?.grille ?? KENDO_ARMOUR_DENSITIES.grille,
  };
  return {
    parts: [
      {
        id: "shell",
        ...padded,
        shape: {
          type: "dome",
          radii: {
            x: scaled(0.5, width),
            y: crown,
            z: scaled(0.5, difference(depth, bulge)),
          },
          wall: pad,
          latitude: { from: 0, to: 90 },
        },
      },
      {
        id: "grille",
        ...metal,
        shape: {
          type: "path",
          radius: bar,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: { x: beside, y: difference(front, middle) },
              from: 0,
              to: 180,
            },
          ],
        },
      },
      ...HANDS.map(({ name, side }) => ({
        id: `sideBar${name}`,
        ...metal,
        shape: {
          type: "strut" as const,
          radius: bar,
          from: {
            part: null,
            offset: { x: scaled(side, beside), y: chin, z: middle },
          },
          to: {
            part: null,
            offset: { x: scaled(side, beside), y: brow, z: middle },
          },
        },
      })),
      {
        id: "middleBar",
        ...metal,
        shape: {
          type: "strut",
          radius: bar,
          from: { part: null, offset: { y: chin, z: front } },
          to: { part: null, offset: { y: difference(brow, step), z: front } },
        },
      },
      ...HANDS.map(({ name }) => ({
        id: `shoulder${name}`,
        ...padded,
        shape: {
          type: "box" as const,
          width: pad,
          height: quantity<Dimension>("shoulderLength"),
          depth: quantity<Dimension>("shoulderDepth"),
        },
      })),
      {
        id: "throatFlap",
        ...padded,
        shape: {
          type: "box",
          width: quantity<Dimension>("throatWidth"),
          height: difference(chin, bar),
          depth: pad,
        },
      },
    ],
    repeats: [
      {
        parts: ["grille"],
        at: { part: null, offset: { y: chin, z: middle } },
        course: { type: "line", along: "y", align: "min" },
        count: bars,
        spacing: step,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: brow, z: middle } },
        child: { part: "shell" },
      },
      {
        parent: { part: null, turn: { x: 90 } },
        child: { part: "grille" },
      },
      // A flap's outer top edge lies on the shell's edge, behind the side bar.
      ...HANDS.map(({ name, side }) => ({
        parent: {
          part: null,
          offset: {
            x: scaled(scaled<Dimension>(side, 0.5), width),
            y: brow,
            z: difference(middle, bar),
          },
          turn: { z: scaled(side, quantity<Dimension>("shoulderSpread")) },
        },
        child: {
          part: `shoulder${name}`,
          align: {
            x: side > 0 ? ("max" as const) : ("min" as const),
            y: "max" as const,
            z: "max" as const,
          },
        },
      })),
      {
        parent: { part: null, offset: { z: scaled(0.5, depth) } },
        child: { part: "throatFlap", align: { y: "min", z: "max" } },
      },
    ],
    fits: [{ parts: ["grille", "sideBarLeft", "sideBarRight", "middleBar"], depth: bar }],
    // A positive travel lifts a shoulder flap outward and lays the throat flap
    // back against the throat.
    joints: [
      ...HANDS.map(({ name, side }) => ({
        id: `lift${name}` as const,
        kind: "hinge" as const,
        at: {
          part: `shoulder${name}`,
          align: {
            x: side > 0 ? ("max" as const) : ("min" as const),
            y: "max" as const,
          },
          facing: { out: { x: 0, y: 0, z: side }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: [`shoulder${name}`],
        rides: null,
        travel: quantity<Dimension>("shoulderSwing"),
        reverse: quantity<Dimension>("shoulderSpread"),
      })),
      {
        id: "throat",
        kind: "hinge",
        at: {
          part: "throatFlap",
          // The flap's rear upper edge, so that no corner of the thick pad rises
          // into the bars, which run back over it on either side.
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["throatFlap"],
        rides: null,
        travel: quantity<Dimension>("throatSwing"),
      },
    ],
    relations: [
      {
        type: "apart",
        things: ["shoulderLeft", "shoulderRight"],
        from: ["sideBarLeft", "sideBarRight", "grille", "shell"],
      },
      { type: "apart", things: ["throatFlap"], from: ["grille", "middleBar"] },
    ],
    sites: touching([
      {
        id: "wear",
        at: {
          part: "shell",
          align: { y: "max" },
          offset: { y: scaled(-1, pad) },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "men",
        at: { part: "shell", align: { y: "max" } },
      },
      {
        id: "tsuki",
        at: {
          part: "throatFlap",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
  };
}
