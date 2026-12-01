import { AutoMovieEngineLoftChain, AutoMovieEngineLoftJet } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "../AutoMovieHumanConicLoft";
import { AutoMovieHumanFeatureNet } from "../AutoMovieHumanFeatureNet";
import { AutoMovieHumanFeatureTemplate as T } from "../AutoMovieHumanFeatureTemplate";
import { AutoMovieHumanSegmentFrame as F } from "../AutoMovieHumanSegmentFrame";

/*
 * f1's auricle as feature templates on its plate (`AutoMovieHumanF1Plate`): ridges standing along the ear frame's plane normal over the
 * plate's lateral face, carried onto the plate's chart as one relief net (`AutoMovieHumanFeatureNet`), the face note's auricle
 * (`face-one-shot.md`, "The auricle").
 *
 * Frame: the ear's segment frame (`AutoMovieHumanF1Placement`, `ear`), millimetres: x across the auricle (forward +), y along its long
 * axis (up +), z along its plane normal (lateral +).
 *
 * Source: `test/src/reference-conics/FamilyConicJoints.ts --ear-heights` on f1's reference: in planes square to the long axis every
 * millimetre, lines along the normal 0.5 mm apart, the reference's lateral skin less the plate's lateral face; each ridge of that relief
 * is tracked from plane to plane, and its landmarks are read every 3 mm: the crest across the plane and the plate's face under it, the
 * relief's height there, and its half widths at half height to each side. A half width at half height `w` is a ramp's half width `w /
 * 0.5`, the plateau profile with no plateau (`flat` 0) standing at half its height half way out. No published dimension inside the
 * auricle was found (face-one-shot.md), so every size here is f1's own reading, an ESTIMATE for any other ear until the other
 * references are read.
 */
export namespace AutoMovieHumanF1EarFeatures {
  /*
   * The scapha, the hollow between the helix's rim and the antihelix, up the back from y 2 to 27 mm. The plate is the hull of the auricle
   * (`AutoMovieHumanF1Plate`, a taut tape over its skin), so the rim and the antihelix stand at its face and the scapha sinks under it.
   * Read between the stored crest lines of the helix's back limb and the antihelix (`AutoMovieHumanF1Joints.helix` and `.antihelix`,
   * crests read by `FamilyConicScan.ts helix ... ridges`): on each plane the skin's deepest point under the plate's face between them,
   * its depth, and its half width at half depth toward the antihelix (front). The back wall is the rim's inner side, which rises within
   * the reading's 0.5 mm step beside the floor; 1.5 mm stands for it. Landmarks: the floor's x, y and the plate's face z, mm. It ends at
   * y 27: above it the readings (5.0 to 5.5 mm deep at y 30 to 36) lie under the helix's top curl, where the auricle overhangs along its
   * normal (`FamilyConicJoints.ts --ear`, y 36 to 40) and the line reads the skin behind the curl; carried there, the hollow dug a round
   * pit at the upper back.
   */
  const SCAPHA: readonly { at: AutoMovieVector3Tuple; height: number; front: number; back: number }[] = [
    { at: [-21.5, 2, 5.05], height: -1.35, front: 3, back: 1.5 },
    { at: [-22, 10, 5.06], height: -2.36, front: 1.5, back: 1.5 },
    { at: [-23, 16, 4.6], height: -2.69, front: 1.5, back: 1.5 },
    { at: [-23.5, 22, 3.53], height: -3.08, front: 2, back: 1.5 },
    { at: [-23.5, 27, 4.41], height: -4.72, front: 4.5, back: 1.5 },
  ];

  export const TEMPLATES: readonly T.ITemplate[] = [ridge("scapha", SCAPHA)];

  /**
   * The plate's relief net: the templates carried onto the plate's lateral face, standing along the ear frame's normal.
   *
   * @param plate The plate as placed, the +Z side.
   * @param frame The ear's segment frame at the same pose.
   */
  export function nets(plate: IAutoMovieHumanConicLoft.IFamily, frame: IAutoMovieHumanSegmentFrame): IAutoMovieLoftRelief[] {
    const loft = AutoMovieHumanConicLoft.create({ ...plate, reliefs: undefined }, plate.knots);
    if (loft.chain === null) throw new Error("ear features: the plate does not loft");
    const chain = loft.chain;
    const normal: AutoMovieVector3Tuple = F.toWorldDirection(frame, [0, 0, 1]);
    // The lateral face: the half of the lens whose middle faces along the ear's normal.
    const [front, back] = [0, Math.PI].map((phase: number): number => {
      const middle: number = (plate.knots[0]! + plate.knots.at(-1)!) / 2;
      const p: number[] = AutoMovieEngineLoftChain.point(chain, middle, phase);
      const q: number[] = AutoMovieEngineLoftChain.point(chain, middle, phase + Math.PI);
      return (p[0]! - q[0]!) * normal[0] + (p[1]! - q[1]!) * normal[1] + (p[2]! - q[2]!) * normal[2];
    }) as [number, number];
    const middle: number = front >= back ? 0 : Math.PI;
    // The window starts above the plate's root: the root's merge loops round the whole plate at stations 8.7 to 18.9 mm, where the plate
    // runs into the head, and heights under that blend's rails turned its normal over (`root.plate`, `unfolded blend`) or left it no rail.
    // Its first nonzero row stands past the loop's top, its 0.5 mm rails and its 4 mm fairing.
    const above: number = 22;
    // The plate's unit normal from its jet, signed once at the window's middle so that it points out of the lateral face there and keeps
    // that side as the face curls toward the rim.
    function unitNormal(s: number, t: number): AutoMovieVector3Tuple {
      const n: AutoMovieVector3Tuple | null = AutoMovieEngineLoftJet.normal(AutoMovieEngineLoftJet.at(chain, s, t));
      if (n === null) throw new Error("ear features: the plate has no normal at station " + s + ", phase " + t);
      return n;
    }
    const centre: AutoMovieVector3Tuple = unitNormal((above + plate.knots.at(-1)!) / 2, middle);
    const outward: number = centre[0] * normal[0] + centre[1] * normal[1] + centre[2] * normal[2] >= 0 ? 1 : -1;
    return [
      AutoMovieHumanFeatureNet.create({
        name: "ear.features",
        templates: TEMPLATES,
        at: (s: number, t: number): AutoMovieVector3Tuple =>
          F.toLocal(frame, AutoMovieEngineLoftChain.point(chain, s, t) as AutoMovieVector3Tuple),
        stations: { start: above, end: plate.knots.at(-1)! },
        phases: { start: middle - 1.45, end: middle + 1.45 },
        rows: NET_ROWS,
        columns: NET_COLUMNS,
        axis: normal,
        // The hollows stand along the plate's own normal: toward the rim the lateral face curls away from the ear's normal, and a depth
        // along that one axis dug sideways into the face there, a pit at the scapha's deep top end.
        stand: {
          normal: (s: number, t: number): AutoMovieVector3Tuple => {
            const n: AutoMovieVector3Tuple = unitNormal(s, t);
            return [outward * n[0], outward * n[1], outward * n[2]];
          },
          turn: F.toWorldDirection(frame, [1, 0, 0]),
        },
      }),
    ];
  }

  /*
   * Controls of the net: about 0.75 mm apart along the plate's 60.5 mm of course and its lateral face, so a ridge's 0.5 to 1 mm steep
   * side stands within the quasi-interpolant's bound `h^2 |f''| / 6` of a few tenths of a millimetre.
   */
  const NET_ROWS: number = 84;
  const NET_COLUMNS: number = 48;

  function ridge(
    name: string,
    marks: readonly { at: AutoMovieVector3Tuple; height: number; front: number; back: number }[],
  ): T.ITemplate {
    // On these crests' lines, running up the ear with the normal outward, the template's `across` points backward (`z x y = -x`).
    const widths: [number, number][] = marks.map((m): [number, number] => [m.back / 0.5, m.front / 0.5]);
    // The deepest or the highest landmark: the template's sign and size (`ITemplate.varying`).
    const height: number = marks.reduce((best: number, m): number => (Math.abs(m.height) > Math.abs(best) ? m.height : best), 0);
    const half: number = Math.max(...widths.flat());
    return {
      ...T.curve(
        marks.map((m): AutoMovieVector3Tuple => m.at),
        { name, class: "pad", segment: "ear", outward: [0, 0, 1], half, height, flat: 0 },
      ),
      varying: { heights: marks.map((m): number => m.height), sides: widths },
    };
  }
}
