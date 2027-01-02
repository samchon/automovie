import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanMouthPrior,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import type { IHumanDentition } from "../mouth-prior/IHumanDentition";
import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchBeta } from "./humanMouthArchBeta";
import { humanMouthArchContact } from "./humanMouthArchContact";
import { humanMouthArchCrownSpan } from "./humanMouthArchCrownSpan";
import { humanMouthArchWalk } from "./humanMouthArchWalk";

/**
 * Teeth of one jaw, both sides, between contact points on the upper arch
 * inset by an offset.
 *
 * The arch carries the contact points, so its half length is the arch
 * perimeter of one quadrant, the sum of its crowns' mesiodistal widths
 * (`humanMouthArch`). Each contact stands the widths before it along the
 * curve from the midline, and each crown's section at its contacts' height
 * (`humanMouthArchContact`) is centred on the chord between its two
 * contacts, its mesiodistal direction the chord's. Neighbours share the
 * plane through their contact normal to the arch, and the crown's widths at
 * its contacts and its neck are the most that keep every section half the
 * closed film behind each such plane (`humanMouthArchCrownSpan`), so they
 * touch without crossing where the arch turns between them. A crown that no
 * width keeps behind those planes takes its own widths and crosses its
 * neighbours. Each crown leans labially by its kind's
 * inclination about that section, so its edge stands outward of the arch
 * and its narrower sections above and below the contacts part from its
 * neighbours'; the edge's height lies on the occlusal plane.
 *
 * Each side is placed from its own crowns. A turned crown turns about its axis in
 * its place, so it may cross a neighbour as crowded teeth do.
 *
 * @param crowns The jaw's crowns.
 * @param upper The upper arch.
 * @param inset Inward offset of this jaw's contact curve from the upper's,
 *   mm (the overjet for the lower).
 * @param start Forward place of the upper arch's front, mm.
 * @param edge The upper incisal edge `[x, y]`, mm.
 * @param cant Slope of the occlusal plane, rise per millimetre backward.
 * @param overbite Vertical overlap of the incisors, mm. The upper jaw takes none.
 * @param jaw Which jaw.
 * @param accuracy Greatest distance between the walked chords and the arch, mm.
 * @param notes Takes an entry for each crown that crosses its neighbours.
 * @returns The jaw's teeth, the +Z (anatomical right) side first.
 */
export function humanMouthArchPlace(
  crowns: IHumanDentition.IRows,
  upper: IHumanMouthArch.IArch,
  inset: number,
  start: number,
  edge: IHumanMouthArch.PlaceEdge,
  cant: number,
  overbite: number,
  jaw: "upper" | "lower",
  accuracy: number,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IAutoMovieHumanToothPlacement[] {
  const front: number = humanMouthArchBeta(upper, 0);
  const out: IAutoMovieHumanToothPlacement[] = [];
  const sameWidths: boolean =
    crowns.right.length === crowns.left.length &&
    crowns.right.every((tooth, i) => tooth.width === crowns.left[i]!.width);
  let sharedContacts: IHumanMouthArchStep[] | undefined;
  let sharedAlongs: [number, number][] | undefined;
  const sharedSpans: (ReturnType<typeof humanMouthArchCrownSpan> | undefined)[] = [];
  for (const [side, row] of [
    [1, crowns.right],
    [-1, crowns.left],
  ] as const) {
    let contacts: IHumanMouthArchStep[];
    let alongs: [number, number][];
    if (side < 0 && sameWidths && sharedContacts !== undefined && sharedAlongs !== undefined) {
      contacts = sharedContacts;
      alongs = sharedAlongs;
    } else {
      const lengths: number[] = [0];
      for (const crown of row)
        lengths.push(lengths[lengths.length - 1]! + crown.width);
      contacts = humanMouthArchWalk(
        upper,
        lengths,
        inset,
        accuracy,
      );
      // Each chord's mesiodistal direction `[lateral, depth]`, from the midline.
      alongs = row.map(
        (_: unknown, i: number): [number, number] => {
          const dl: number = contacts[i + 1]!.lateral - contacts[i]!.lateral;
          const dd: number = contacts[i + 1]!.depth - contacts[i]!.depth;
          const chord: number = AutoMovieGeometryMath.hypot(dl, dd);
          return [dl / chord, dd / chord];
        },
      );
      if (side > 0 && sameWidths) {
        sharedContacts = contacts;
        sharedAlongs = alongs;
      }
    }
    row.forEach((
      tooth: IAutoMovieHumanMouthPrior.ITooth,
      i: number,
    ): void => {
      const mesial: IHumanMouthArchStep = contacts[i]!;
      const distal: IHumanMouthArchStep = contacts[i + 1]!;
      const along: [number, number] = alongs[i]!;

      // The arch is convex toward the front, so outward is the chord turned
      // toward the front and the side.
      const outward2: [number, number] = [-along[1], along[0]];
      const lateral: number = (mesial.lateral + distal.lateral) / 2;
      const depth: number = (mesial.depth + distal.depth) / 2;
      const lean: number = HUMAN_MOUTH_PRIOR_CROWN[tooth.kind].lean;

      // Neighbours share the plane through their contact normal to the arch
      // there, the mean of their chords' directions; the central incisors
      // share the midline's, and the last crown's distal plane is square to
      // its chord.
      let span: ReturnType<typeof humanMouthArchCrownSpan>;
      const rightTooth: IAutoMovieHumanMouthPrior.ITooth | undefined =
        side < 0 && sameWidths ? crowns.right[i] : undefined;
      if (
        rightTooth !== undefined &&
        sharedSpans[i] !== undefined &&
        rightTooth.kind === tooth.kind &&
        rightTooth.width === tooth.width &&
        rightTooth.depth === tooth.depth &&
        rightTooth.height === tooth.height &&
        rightTooth.neck === tooth.neck
      ) {
        span = sharedSpans[i]!;
      } else {
        const before: [number, number] = i === 0 ? [along[0], -along[1]] : alongs[i - 1]!;
        const after: [number, number] = alongs[i + 1] ?? along;
        span = humanMouthArchCrownSpan(tooth, [lateral, depth], along, [
          { point: [mesial.lateral, mesial.depth], toward: unit2([-(before[0] + along[0]), -(before[1] + along[1])]) },
          { point: [distal.lateral, distal.depth], toward: unit2([along[0] + after[0], along[1] + after[1]]) },
        ]);
        if (side > 0 && sameWidths) sharedSpans[i] = span;
      }
      const crown: IAutoMovieHumanMouthPrior.ITooth = { ...tooth, ...span };
      const name: string = `${jaw}.${side > 0 ? "right" : "left"}.${crown.name}`;
      if (span === null)
        notes.push({
          node: `mouth.teeth.${jaw}`,
          contract: "a crown fits between its neighbours",
          detail: `The crown ${name}, ${tooth.width} mm wide and ${tooth.depth} mm deep, has no room between its neighbours on the arch. It is drawn with its own widths and crosses them.`,
        });
      const x: number = start - (front - depth);

      // The crown leans labially toward its edge by its kind's inclination,
      // turning about its contacts' section, which the arch places.
      const square: [number, number, number] = unit([
        outward2[1],
        0,
        side * outward2[0],
      ]);
      const chord: [number, number, number] = unit([along[1], 0, side * along[0]]);
      const turn: number = ((crown.turn ?? 0) * Math.PI) / 180;
      const outward: AutoMovieVector3Tuple = turn === 0
        ? square
        : AutoMovieGeometrySolidVector.combine([[AutoMovieGeometryMath.cos(turn), square], [AutoMovieGeometryMath.sin(turn), chord]]);
      const axis: [number, number, number] = unit([
        outward[0] * lean,
        jaw === "upper" ? -1 : 1,
        outward[2] * lean,
      ]);
      const contact: number = humanMouthArchContact(crown);

      // Upper tips sit on the occlusal plane through the incisal edge, read
      // at the edge's own forward place; lower incisors overlap them by the
      // overbite, fading to cusps meeting at the premolars and molars.
      const overlap: number =
        crown.kind === "incisor" ? 1 : crown.kind === "canine" ? 0.5 : 0;
      const tip: number =
        edge[1] +
        cant * (edge[0] - (x + axis[0] * (crown.height - contact))) +
        overbite * overlap;
      out.push({
        name,
        crown,
        jaw,
        side: side > 0 ? "right" : "left",
        neck: [
          x - axis[0] * contact,
          tip - axis[1] * crown.height,
          side * lateral - axis[2] * contact,
        ],
        axis,
        along: turn === 0
          ? chord
          : AutoMovieGeometrySolidVector.combine([[AutoMovieGeometryMath.cos(turn), chord], [-AutoMovieGeometryMath.sin(turn), square]]),
        out: outward,
      });
    });
  }
  return out;
}

/** A plan direction scaled to unit length. */
function unit2(v: [number, number]): [number, number] {
  const n: number = AutoMovieGeometryMath.hypot(v[0], v[1]);
  return [v[0] / n, v[1] / n];
}

/**
 * A vector scaled to unit length; the zero vector stays zero.
 */
function unit(v: [number, number, number]): [number, number, number] {
  // A zero vector stays zero.
  return AutoMovieGeometrySolidVector.unit(v) ?? [0, 0, 0];
}
