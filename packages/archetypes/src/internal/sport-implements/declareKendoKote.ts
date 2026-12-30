import type { AutoMovieArchetypeKendoKote } from "../../models/sport/equipment/AutoMovieArchetypeKendoKote";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IKendoPiece } from "./IKendoPiece";
import { SPORT_COLORS } from "./SPORT_COLORS";
import { kendoPad } from "./kendoPad";

/**
 * The kote: a hollow cuff round the forearm and a hollow mitten with a thumb,
 * which bends at the wrist toward the palm. The fingers point along `+Y` and the
 * back of the hand faces `-Z`, so a right hand's thumb lies on `+X`.
 *
 * A drawn sleeve within the padding runs from the cuff to the mitten and closes the
 * gap that opens at the back of the wrist as the hand bends.
 *
 * @reference [FIK Regulations of Kendo Shiai and Shinpan](https://www.kendo.or.jp/wp/wp-content/uploads/2025/01/RevisionE-Regulations-of-Kendo-Shiai-and-Shinpan-20230726.pdf):
 *   struck target regions in Article 14
 */
export function declareKendoKote(
  params: AutoMovieArchetypeKendoKote.IParams,
): IKendoPiece<AutoMovieArchetypeKendoKote.Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.kendoKote, ...params.colors };
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const pad = quantity<Dimension>("padThickness");
  const cuffLength = quantity<Dimension>("cuffLength");
  const cuff = scaled(0.5, quantity<Dimension>("cuffDiameter"));
  const thumb = scaled(0.5, quantity<Dimension>("thumbDiameter"));
  const thumbLength = quantity<Dimension>("thumbLength");
  const opening = quantity<Dimension>("thumbDiameter");
  const outer = {
    x: scaled(0.5, quantity<Dimension>("width")),
    y: scaled(0.5, depth),
  };
  const inner = { x: difference(outer.x, pad), y: difference(outer.y, pad) };
  const center = { x: 0, y: 0 };
  const side: 1 | -1 = params.hand === "left" ? -1 : 1;
  // The mitten's wall is open round the thumb, from one edge of the gap on
  // round the hand to the other.
  const start = side > 0 ? 0 : 180;
  const gap = scaled(0.5, quantity<Dimension>("thumbGap"));
  const from = sum(start, gap);
  const to = difference(sum<Dimension>(start, 360), gap);
  const closed = difference(difference(height, pad), sum(cuffLength, opening));
  const padded = kendoPad(params, colors.pad);
  const upright = { x: 90 };
  return {
    parts: [
      {
        id: "cuff",
        ...padded,
        color: colors.cuff,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: cuff, inner: difference(cuff, pad) },
            { y: cuffLength, outer: cuff, inner: difference(cuff, pad) },
          ],
        },
      },
      {
        id: "palm",
        ...padded,
        shape: {
          type: "extrusion",
          outer: [
            { center, radii: outer, from, to },
            { center, radii: inner, from: to, to: from },
          ],
          depth: opening,
        },
      },
      {
        id: "mitten",
        ...padded,
        shape: {
          type: "extrusion",
          outer: [{ center, radii: outer, from: 0, to: 360 }],
          holes: [[{ center, radii: inner, from: 0, to: 360 }]],
          depth: closed,
        },
      },
      {
        id: "tip",
        ...padded,
        shape: {
          type: "extrusion",
          outer: [{ center, radii: outer, from: 0, to: 360 }],
          depth: pad,
        },
      },
      {
        id: "thumb",
        ...padded,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: thumb, inner: difference(thumb, pad) },
            {
              y: difference(thumbLength, pad),
              outer: thumb,
              inner: difference(thumb, pad),
            },
          ],
        },
      },
      {
        id: "thumbTip",
        ...padded,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: thumb },
            { y: pad, outer: thumb },
          ],
        },
      },
      {
        id: "fold",
        color: padded.color,
        shape: {
          type: "skin",
          tubes: [
            {
              type: "sections",
              sections: [
                {
                  at: { part: null, offset: { y: difference(cuffLength, pad) } },
                  across: difference(cuff, scaled(0.5, pad)),
                  along: difference(cuff, scaled(0.5, pad)),
                  influences: [{ part: "cuff", weight: 1 }],
                },
                {
                  at: { part: null, offset: { y: sum(cuffLength, pad) } },
                  across: difference(outer.x, scaled(0.5, pad)),
                  along: difference(outer.y, scaled(0.5, pad)),
                  influences: [{ part: "palm", weight: 1 }],
                },
              ],
            },
          ],
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "cuff" } },
      {
        parent: {
          part: null,
          offset: { y: sum(cuffLength, scaled(0.5, opening)) },
          turn: upright,
        },
        child: { part: "palm" },
      },
      {
        parent: {
          part: null,
          offset: {
            y: sum(sum(cuffLength, opening), scaled(0.5, closed)),
          },
          turn: upright,
        },
        child: { part: "mitten" },
      },
      {
        parent: {
          part: null,
          offset: { y: difference(height, scaled(0.5, pad)) },
          turn: upright,
        },
        child: { part: "tip" },
      },
      {
        parent: {
          part: null,
          offset: {
            x: scaled(side, outer.x),
            y: sum(cuffLength, scaled(0.5, opening)),
          },
          turn: { z: scaled(-side, quantity<Dimension>("thumbSpread")) },
        },
        child: { part: "thumb" },
      },
      {
        parent: { part: "thumb", align: { y: "max" } },
        child: { part: "thumbTip" },
      },
    ],
    fits: [{ parts: ["thumb", "palm", "mitten"], depth: pad }],
    // The axis lies on the mitten's palm side, where the fold stays closed.
    joints: [
      {
        id: "wrist",
        kind: "hinge",
        at: {
          part: "palm",
          axes: "model",
          offset: { y: scaled(-0.5, opening), z: scaled(0.5, depth) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["palm", "mitten", "tip", "thumb", "thumbTip"],
        rides: null,
        travel: quantity<Dimension>("wristBend"),
      },
    ],
    relations: [
      { type: "apart", things: ["palm", "mitten"], from: ["cuff"] },
    ],
    sites: touching([
      // The hand's back rests a padding's thickness inside the mitten's.
      {
        id: "wear",
        at: {
          part: "palm",
          axes: "model",
          offset: {
            y: difference(
              quantity<Dimension>("wearReach"),
              scaled(0.5, opening),
            ),
            z: difference(pad, scaled(0.5, depth)),
          },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "kote",
        at: {
          part: "cuff",
          offset: {
            y: difference(cuffLength, quantity<Dimension>("strikeReach")),
            z: scaled(-1, cuff),
          },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ]),
  };
}

type Dimension = AutoMovieArchetypeKendoKote.Dimension;
