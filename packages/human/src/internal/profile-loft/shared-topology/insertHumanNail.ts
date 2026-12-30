import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IHumanJoinSections } from "./IHumanJoinSections";
import { findRowByPlace } from "./findRowByPlace";
import { humanNailAngles } from "./humanNailAngles";
import { readHumanJoinWall } from "./readHumanJoinWall";
import { sampleSketchInto } from "./sampleSketchInto";
import { sketchRingCenter } from "./sketchRingCenter";
import { traceHumanNailBanks } from "./traceHumanNailBanks";

/**
 * Continue a digit across its two banks, exposed plate and free edge.
 *
 * The first and last bank anchors and the central back point of a nail
 * close its solid below the skin. Only the intervening plate is eligible.
 * A nail and its bed use the same longitudinal and angular address.
 */
export function insertHumanNail(
  builder: HumanQuadManifoldBuilder,
  root: readonly number[],
  direction: number,
  skin: IHumanSkinSketch,
  plate: IHumanSkinSketch,
  bed: NonNullable<IHumanSkinSketch["nail"]>,
  mirror: boolean,
  digitOwner: number,
  plateOwner: number,
  digit: string,
  sections?: IHumanJoinSections,
): number[] {
  const count: number = skin.rows[0]!.length;
  const places: readonly number[] = skin.places!;
  const steps: number = bed.turns[0]!.length - 3;
  // Keep the whole nail and at least half a full turn of the original pulp.
  const initial: Float64Array = humanNailAngles(bed.turns[0]!, count);
  const n: number = initial.length;
  const buf: Float64Array = new Float64Array(3 * n);
  // The shaft has already transported its first column to the pulp.
  let previous: readonly number[] = root;
  const offset: number = (n - steps) / 2;
  const at = (k: number): number => (n + direction * k) % n;
  const suffix: string = mirror ? ".right" : "";
  const firstBank: number[] = [];
  const lastBank: number[] = [];
  const last: number = bed.places.length - 1;
  const edge: number = bed.places[last]!;
  const finish: number = places.at(-1)!;
  const axis: AutoMovieVector3Tuple = [0, 0, 0];
  const centre: number = 1 + steps / 2;
  const banks = traceHumanNailBanks(skin, mirror);
  const name: string = `${digit}Nail${suffix}`;
  let visible: boolean = false;
  let seated: boolean = false;
  const rises: Float64Array = new Float64Array(steps + 2);
  const strip = (place: number, section: number, roll: number): void => {
    const row: number = findRowByPlace(places, place);
    const angles: Float64Array = section === 0 ? initial : humanNailAngles(bed.turns[section]!, count);
    const outer = plate.rows[section]!;
    const points = plate.rows[section + roll];
    const front = outer[centre]!;
    const back = outer.at(-1)!;
    for (let d: number = 0; d < 3; ++d) axis[d] = front[d]! - back[d]!;
    for (let c: number = 0; c < n; ++c) {
      const share: number = ((angles[c]! + 360) % 360) / 360;
      const i: number = 3 * c;
      sampleSketchInto(skin, row, share * count, false, buf, i);
      const j: number = 1 + offset + steps - c;
      if (j < 1 || j > steps + 1) continue;
      const p = points?.[j];
      rises[j] = p === undefined ? 0 : (p[0] - buf[i]!) * axis[0]
        + (p[1] - buf[i + 1]!) * axis[1] + (p[2] - buf[i + 2]!) * axis[2];
    }
    // Trace a single exposed interval outwards to the banks. Detached
    // crossings of a turned-back edge do not form another nail.
    let first: number = centre;
    let lastVisible: number = centre;
    const trace = points && rises[centre]! > 0
      ? banks(points, centre, angles[offset - 1]! - 360, angles[offset + steps + 1]!) : undefined;
    if (trace) seated = true;
    if (sections && !visible && points && rises[centre]! > 0) {
      const origin = sketchRingCenter(skin, row, mirror);
      const [x, y, z] = points[centre]!;
      const point: AutoMovieVector3Tuple = [mirror ? -x : x, y, z];
      const wall = readHumanJoinWall(sections, origin, point);
      visible = wall ? wall.part === name : sections.field(point).part === name;
    }
    if (!trace && rises[centre]! > 0) {
      while (first > 1 && rises[first - 1]! > 0) --first;
      while (lastVisible < steps + 1 && rises[lastVisible + 1]! > 0) ++lastVisible;
      // Each bank crosses a piecewise linear skin row. Between two
      // plate samples the skin may change slope at a column boundary.
      // Split there before solving the signed separation for zero.
      const cross = (hidden: number, exposed: number): void => {
        if (hidden < 1 || hidden > steps + 1 || rises[hidden] === 0) return;
        const c: number = 1 + offset + steps - hidden;
        const i: number = 3 * c;
        const from: number = angles[c]! * count / 360;
        const to: number = angles[c + hidden - exposed]! * count / 360;
        if (from === to) return;
        const a = points![hidden]!;
        const b = points![exposed]!;
        const dir: number = Math.sign(to - from);
        let left: number = from;
        let low: number = rises[hidden]!;
        let right: number = dir > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1;
        let high: number = rises[exposed]!;
        for (; dir * (to - right) > 0; right += dir) {
          sampleSketchInto(skin, row, right, false, buf, i);
          const t: number = (right - from) / (to - from);
          let rise: number = 0;
          for (let d: number = 0; d < 3; ++d)
            rise += (a[d]! + t * (b[d]! - a[d]!) - buf[i + d]!) * axis[d]!;
          if (rise >= 0) {
            high = rise;
            break;
          }
          left = right;
          low = rise;
        }
        if (dir * (to - right) <= 0) right = to;
        const col: number = left - low * (right - left) / (high - low);
        sampleSketchInto(skin, row, col, false, buf, i);
        angles[c] = col * 360 / count;
      };
      cross(first - 1, first);
      cross(lastVisible + 1, lastVisible);
    } else first = centre + 1;
    // A bank may have several buried samples. The two physical bank
    // rails always own the crossings. Redistribute intervening supports
    // along the exposed partial plate segment, keeping the count fixed.
    const ring: number[] = new Array<number>(n);
    for (let k: number = 0; k < n; ++k) {
      const c: number = at(k);
      const j: number = 1 + offset + steps - c;
      const i: number = 3 * c;
      if (trace && j >= 1 && j <= steps + 1) {
        const { digit: bank, site } = trace(j, section + roll);
        ring[k] = builder.addVertex({ pos: site.point, owner: bank ? digitOwner : plateOwner,
          station: site.station, share: site.share });
        if (bank) builder.setTrimSeed(ring[k]!, site.point);
      } else if (first <= lastVisible && j >= 1 && j <= steps + 1 &&
        ((j < first && first > 2) || (j > lastVisible && lastVisible < steps))) {
        const near = j < first ? first : lastVisible;
        const end = j < first ? 1 : steps + 1;
        const crossing = c + j - near + Math.sign(near - end);
        const fraction = (j - end) / (near - end);
        const p = points![near]!;
        const x = buf[3 * crossing]!;
        const y = buf[3 * crossing + 1]!;
        const z = buf[3 * crossing + 2]!;
        if (j === end) {
          ring[k] = builder.addVertexXYZ(mirror ? -x : x, y, z,
            digitOwner, place, ((angles[crossing]! + 360) % 360) / 360);
        } else {
          const px = x + fraction * (p[0] - x);
          ring[k] = builder.addVertexXYZ(mirror ? -px : px, y + fraction * (p[1] - y),
            z + fraction * (p[2] - z), plateOwner, section + roll,
            (near - Math.sign(near - end) * (1 - fraction)) / outer.length);
        }
      } else if (j >= first && j <= lastVisible) {
        const p = points![j]!;
        ring[k] = builder.addVertexXYZ(mirror ? -p[0] : p[0], p[1], p[2], plateOwner, section + roll, j / outer.length);
      } else {
        const share: number = ((angles[c]! + 360) % 360) / 360;
        ring[k] = builder.addVertexXYZ(mirror ? -buf[i]! : buf[i]!, buf[i + 1]!, buf[i + 2]!, digitOwner, place, share);
      }
    }
    if (previous.length === n) builder.stitchLoops(previous, ring);
    else {
      // Merge the two cyclic lists in anatomical turn order. Each
      // advance consumes one boundary edge and reverses the last span.
      let i: number = 0;
      let j: number = 0;
      while (i < previous.length || j < n) {
        const a: number = previous[i % previous.length]!;
        const b: number = ring[j % n]!;
        if (i < previous.length && (j === n || (i + 1) * n <= (j + 1) * previous.length)) {
          ++i;
          builder.addTri(a, previous[i % previous.length]!, b);
        } else {
          ++j;
          builder.addTri(a, ring[j % n]!, b);
        }
      }
    }
    if (roll === 0) {
      // Traverse in plate-column order on either winding of the shaft.
      firstBank.push(ring[at(offset + steps)]!);
      lastBank.push(ring[at(offset)]!);
      if (section === 0 || section === last) {
        const ids = Array.from({ length: steps + 1 }, (_, j) => ring[at(offset + steps - j)]!);
        builder.recordPath(`${digit}.${section === 0 ? "bed" : "edge"}${suffix}`, ids);
      }
    }
    previous = ring;
  };
  for (let i: number = 0; i <= last; ++i) strip(bed.places[i]!, i, 0);
  builder.recordPath(`${digit}.bank.first${suffix}`, firstBank);
  builder.recordPath(`${digit}.bank.last${suffix}`, lastBank);
  // Retain the overhanging front before turning onto the pulp. Its
  // underside terminates on the next section and never enters the bed.
  const end: number = plate.rows.length - last;
  for (let i: number = 1; i <= end; ++i)
    strip(edge + (finish - edge) * i / end, last, i);
  if (sections && (!visible || !seated)) sections.notes.push({
    node: name, contract: "each exposed nail meets the digit at both banks",
    detail: !visible ? "No central plate section appears on the exterior of the joined digit."
      : "No complete pair of bank crossings fits between the adjacent pulp columns. Retained the section guides.",
  });
  builder.recordBoundary(`${digit}.tip${suffix}`, previous);
  return Array.from(previous);
}
