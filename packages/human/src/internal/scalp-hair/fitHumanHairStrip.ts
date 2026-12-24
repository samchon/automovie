import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HAIR_STRIP_COLUMNS as COLUMNS } from "./HUMAN_HAIR_STRIP_COLUMNS";
import { HUMAN_HAIR_TILE_SHADE } from "./HUMAN_HAIR_TILE_SHADE";
import type { IHumanHairBed } from "./IHumanHairBed";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairStrip } from "./IHumanHairStrip";
import type { IHumanHairWitness } from "./IHumanHairWitness";
import { bendHumanHairNormal } from "./bendHumanHairNormal";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { easeHumanHair as ease } from "./easeHumanHair";
import { locateHumanHairTile } from "./locateHumanHairTile";
import { meetHumanHairSides } from "./meetHumanHairSides";
import { selectHumanHairStations } from "./selectHumanHairStations";

/**
 * Fit one card along one hair.
 *
 * The card runs down the hair at the height of its layer, looks away from the open
 * side of the hair and is as wide as hair lies beside it, but no wider than a share of
 * its length. Every card shows its tile from the roots, which start one by one, and
 * the lining stays behind the hairline. Cards of the inner layers
 * reach under the locks beside them like shingles, and start farther up the head
 * than their hair does, under the card there. Beside a part a card starts over the
 * line and is trimmed to it, so that the heads of all cards form the line together.
 * Narrow cards of the outer layer break the surface up. The lining lies on the scalp.
 *
 * The card follows a smooth curve through the points of its hair, and the end of a hair
 * that was cut straight across lies level.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0), ported:
 *   `supported_shaft` (heights of the layers), `extend_emergence` (eight steps of
 *   2.7 mm up the head), `make_sections` (frames, limits of bend and growth),
 *   `shingle_width`, `measure_section` (width by hair beside the card, arch),
 *   `build_strip` (taper, windows of the tiles, narrower shoulders) and `fit`. The
 *   source fits to the surface of a scan, and here the hair itself is the surface.
 *   Its lining follows meridians of the skull, and here the comb of the cut. A blunt
 *   cut keeps its width to the end, which the source has no word for. The source cuts
 *   the roots off the tiles of its inner layers and has no short hair. The light falls
 *   on a direction three tenths the card's own and else the hair's, and not on nearly
 *   the card's alone, so that highlights run on over neighbours.
 *
 * @param bed Hair, skin and neighbours.
 * @param hair Hair to follow.
 * @param layer Zero for the lining, then base, body and breakup.
 * @param triangles Triangles left to spend.
 * @returns Null where no card fits.
 */
export function fitHumanHairStrip(
  bed: IHumanHairBed, hair: number, layer: number, triangles: number,
): IHumanHairStrip | null {
  const { strands: { points, positions, radii, keys }, locks, centre, field, shell }: IHumanHairBed = bed;
  const random: IHumanHairRandom = createHumanHairRandom(
    keys[hair]! ^ CARDS ^ layer,
  );
  random.next();
  const chance: readonly number[] = [
    random.next(),
    random.next(),
    random.next(),
    random.next(),
  ];
  const side: number = locks.sides[hair]!;
  const tied: boolean = locks.tied[hair] === 1;
  const lining: boolean = layer === 0;
  const inner: boolean = layer === 1 || layer === 2;
  const shingle: boolean = !tied && inner;
  // Along the face the roots stay soft, and no card starts higher than its hair.
  const soft: boolean = locks.edges[hair]! < FACE;

  const nodes: INode[] = walk();
  const long: number = nodes.length === 0 ? 0 : nodes[nodes.length - 1]!.arc;
  if (nodes.length < 4 || long < (lining ? 0.004 : 0.009)) return null;
  // The lining has no roots of its own and would draw the hairline with its edge.
  if (lining && soft) return null;
  if (inner || lining) emerge();
  const limit: number = Math.min(
    ROWS,
    1 + Math.floor(triangles / (2 * (COLUMNS - 1))),
  );
  if (limit < 4) return null;
  const first: number = nodes[0]!.arc;
  const rows: readonly number[] = selectHumanHairStations(
    nodes.map(({ place }: INode): AutoMovieVector3Tuple => place),
    nodes.map(({ arc }: INode): number => arc - first),
    limit,
  );
  const sections: readonly ISection[] | null = cross(
    rows.map((row: number): INode => nodes[row]!),
  );
  if (sections === null) return null;
  for (const scale of [1, 0.76, 0.5]) {
    const strip: IHumanHairStrip | null = build(sections, scale);
    if (strip !== null) return strip;
  }
  return null;

  /** The hair at steps of at most 6 mm, raised to its layer and out of the skin. */
  function walk(): INode[] {
    const out: INode[] = [];
    const height: number = HEIGHTS[layer]! + 0.00016 * (chance[0]! - 0.5);
    for (let k: number = 1; k < points; ++k) {
      const b: number = 3 * (points * hair + k);
      const a: number = b - 3;
      const read = (at: number): AutoMovieVector3Tuple => [
        positions[at]!,
        positions[at + 1]!,
        positions[at + 2]!,
      ];
      const way: AutoMovieVector3Tuple = less(read(b), read(a));
      const length: number = size(way);
      if (length < 1e-6) continue;
      // The slopes at both ends, half the way from the point before to the point after.
      const into: AutoMovieVector3Tuple = k === 1
        ? way
        : scaled(less(read(b), read(a - 3)), 0.5);
      const forth: AutoMovieVector3Tuple = k === points - 1
        ? way
        : scaled(less(read(b + 3), read(a)), 0.5);
      const parts: number = Math.ceil(length / 0.006);
      for (let part: number = out.length === 0 ? 0 : 1; part <= parts; ++part) {
        const t: number = part / parts;
        const at: AutoMovieVector3Tuple = add(
          add(add(read(a), way, t * t * (3 - 2 * t)), into, t * (1 - t) ** 2),
          forth,
          t * t * (t - 1),
        );
        const along: AutoMovieVector3Tuple = unit(add(
          add(scaled(way, 6 * t * (1 - t)), into, (1 - t) * (1 - 3 * t)), forth, t * (3 * t - 2),
        )) ?? scaled(way, 1 / length);
        const normal: AutoMovieVector3Tuple = face(
          at,
          field.find(at, side, along),
        );
        const place: AutoMovieVector3Tuple = lining
          ? line(at, normal)
          : clear(add(at, normal, height), 0.0005);
        const before: INode | undefined = out[out.length - 1];
        const step: number = before === undefined
          ? 0
          : gap(place, before.place);
        if (before !== undefined && step < 0.00012) continue;
        const arc: number = before === undefined ? 0 : before.arc + step;
        out.push({
          place, normal, arc, along,
          colour: [0, 1, 2].map((c: number): number =>
            bed.colours[a + c]! + t * (bed.colours[b + c]! - bed.colours[a + c]!)) as unknown as AutoMovieVector3Tuple,
        });
        if (lining && arc > LINED) return out;
      }
    }
    return out;
  }

  /** Go on from the root up the head, as far as hair of the same side lies there. */
  function emerge(): void {
    let last: INode = nodes[0]!;
    if (last.normal[1] < 0.13) return;
    let way: AutoMovieVector3Tuple | null = unit(
      flat(less(last.place, nodes[2]!.place), last.normal),
    );
    // A soft card may start higher only on its way to a part, and never into the face.
    if (
      soft &&
      (side === 0 ||
      way === null ||
      way[2] * (last.place[2] -
      centre[2]) > -0.8 * Math.abs(last.place[2] - centre[2]))
    )
      return;
    const height: number = shell === null ? 0 : lift(last.place);
    const added: INode[] = [];
    let ended: boolean = false;
    for (
      let step: number = 0;
      step < Math.min(8, long / 0.016) && way !== null;
      ++step
    ) {
      if (
        way[1] < 0.06 &&
        !(side !== 0 &&
        way[2] * (last.place[2] -
        centre[2]) < 0)
      )
        break;
      let reach: number = 0.0027;
      let next: INode | null = null;
      for (
        let halving: number = 0;
        halving < 4 && next === null;
        ++halving, reach /= 2
      )
        next = go(last, way, reach);
      if (next === null) {
        ended = true;
        break;
      }
      added.push(next);
      const turned: AutoMovieVector3Tuple | null = unit(flat(way, next.normal));
      last = next;
      if (reach < 0.0013) break;
      way = turned;
    }
    // The line of a part is drawn by the cards that are trimmed to it.
    if (side !== 0 && way !== null && !own(add(last.place, way, OVER / 2)))
      for (const reach of [OVER / 2, OVER]) {
        const place: AutoMovieVector3Tuple = add(last.place, way, reach);
        added.push({
          ...last,
          place,
          normal: last.normal,
          arc: last.arc - reach,
        });
      }
    // Hair leaves a whorl on every side, and only heads that reach into it cover its middle.
    if (
      side === 0 &&
      !soft &&
      way !== null &&
      (ended ||
      way[1] < 0.06) &&
      last.normal[1] > TOP
    )
      for (const reach of [OVER / 2, OVER]) {
        const aim: AutoMovieVector3Tuple = add(last.place, way, reach);
        added.push({
          ...last,
          place: shell === null ? aim : settle(aim, height),
          arc: last.arc - reach,
        });
      }
    nodes.unshift(...added.reverse());

    function go(
      from: INode,
      along: AutoMovieVector3Tuple,
      reach: number,
    ): INode | null {
      const aim: AutoMovieVector3Tuple = add(from.place, along, reach);
      const at: AutoMovieVector3Tuple = shell === null
        ? aim
        : settle(aim, height);
      if (!own(at)) return null;
      const seen: IHumanHairWitness | null = field.find(at, side, along);
      if (seen === null) return null;
      const normal: AutoMovieVector3Tuple = face(at, seen);
      if (dot(normal, from.normal) < 0.73) return null;
      return {
        place: at,
        normal,
        arc: from.arc - gap(at, from.place),
        along: from.along,
        colour: seen.colour,
      };
    }
  }

  /** Frames, widths and arches at the chosen stations. */
  function cross(chosen: readonly INode[]): ISection[] | null {
    const out: ISection[] = [];
    const width: number = lining
      ? Math.min(HALVES[0]!, locks.edges[hair]! - FACE / 2)
      : HALVES[layer]! * (0.85 + 0.25 * chance[1]!);
    const slim: number = lining ? Infinity : SLIM * long;
    for (let j: number = 0; j < chosen.length; ++j) {
      const node: INode = chosen[j]!;
      const next: AutoMovieVector3Tuple = less(
        chosen[Math.min(chosen.length - 1, j + 1)]!.place,
        chosen[Math.min(chosen.length - 2, j)]!.place,
      );
      const prev: AutoMovieVector3Tuple = less(
        chosen[Math.max(1, j)]!.place,
        chosen[Math.max(0, j - 1)]!.place,
      );
      const into: AutoMovieVector3Tuple | null = unit(prev);
      const forward: AutoMovieVector3Tuple | null = unit(next);
      if (into === null || forward === null || dot(into, forward) <= 0.02)
        return null;
      const along: AutoMovieVector3Tuple = unit(add(into, forward, 1))!;
      const wanted: AutoMovieVector3Tuple | null = unit(
        flat(node.normal, along),
      );
      if (wanted === null) return null;
      let normal: AutoMovieVector3Tuple = wanted;
      const before: ISection | undefined = out[j - 1];
      if (before !== undefined) {
        const bend: number = dot(before.out, along) /
          Math.max(0.04, 1 + dot(before.along, along));
        const carried: AutoMovieVector3Tuple | null = unit(
          add(before.out, add(before.along, along, 1), -bend),
        );
        if (carried === null || dot(carried, wanted) < 0.12) return null;
        const steer: number = Math.min(
          0.28,
          Math.max(0.12, size(next) / 0.035),
        );
        normal =
          unit(flat(add(scaled(carried, 1 - steer), wanted, steer), along))!;
      }
      const across: AutoMovieVector3Tuple = [
        along[1] * normal[2] - along[2] * normal[1],
        along[2] * normal[0] - along[0] * normal[2],
        along[0] * normal[1] - along[1] * normal[0],
      ];
      const turn: number = size(less(forward, into));
      const bound: number = Math.min(
        slim,
        0.52 * Math.min(size(next), size(prev)) / Math.max(0.02, turn),
      );
      const wide: readonly number[] = shingle
        ? bed.pitch(locks.of[hair]!, side, node.place, [across, along, normal]).map(
            (far: number): number =>
              Math.max(
                layer === 1 ? 0.0125 : 0.0092,
                far * (layer === 1 ? 0.94 : 0.78) + 0.002,
              ),
          )
        : [width, width];
      const frame: IFrame = { node, along, across, out: normal };
      const [left, leftSag]: readonly [number, number] = reach(
        frame,
        Math.min(wide[0]!, bound),
        -1,
      );
      const [right, rightSag]: readonly [number, number] = reach(
        frame,
        Math.min(wide[1]!, bound),
        1,
      );
      const narrow: number = Math.min(left, right);
      out.push({
        ...frame,
        left,
        right,
        arch: Math.min(
          0.48 * narrow,
          Math.max(0.31 * narrow, 0.22 * narrow + 0.5 * (leftSag + rightSag)),
        ),
      });
    }
    // Sudden shoulders are smoothed within every measured width.
    const grow = (own: ISection, near: ISection): void => {
      const growth: number = 0.52 * gap(own.node.place, near.node.place);
      const prior: number = Math.min(own.left, own.right);
      own.left = Math.min(own.left, near.left + growth);
      own.right = Math.min(own.right, near.right + growth);
      own.arch *= Math.min(own.left, own.right) / prior;
    };
    for (let j: number = 1; j < out.length; ++j) grow(out[j]!, out[j - 1]!);
    for (let j: number = out.length - 1; j > 0; --j) grow(out[j - 1]!, out[j]!);
    return out;
  }

  /** Whether a place lies on the side of the parts that the hair grows on. */
  function own(place: AutoMovieVector3Tuple): boolean {
    return meetHumanHairSides(side, locks.side(less(place, centre)));
  }

  /** Half width at a station. A head that reaches over a part is as wide as it may be, for the part trims it. */
  function reach(
    frame: IFrame,
    most: number,
    sign: number,
  ): readonly [number, number] {
    return side !== 0 && frame.node.arc < HEAD && !own(add(frame.node.place, frame.across, sign * most))
      ? [most, 0]
      : measure(frame, most, sign);
  }

  /** How far hair lies beside a station, and how much lower it lies there. */
  function measure(
    frame: IFrame,
    most: number,
    sign: number,
  ): readonly [number, number] {
    let inside: number = LEAST;
    let sag: number = 0;
    const test = (width: number): boolean => {
      const seen: IHumanHairWitness | null = beside(frame, sign * width);
      if (seen === null) return false;
      inside = Math.max(LEAST, width);
      sag = -dot(less(seen.position, frame.node.place), frame.out);
      return true;
    };
    for (let step: number = 1; step <= 4; ++step) {
      if (test(most * step / 4)) continue;
      let outside: number = most * step / 4;
      for (let halving: number = 0; halving < 3; ++halving) {
        const trial: number = (inside + outside) / 2;
        if (!test(trial)) outside = trial;
      }
      break;
    }
    return [inside, sag];
  }

  /** Hair that a card reaches at an offset across it. */
  function beside(
    { node, across, along, out }: IFrame,
    offset: number,
  ): IHumanHairWitness | null {
    const at: AutoMovieVector3Tuple = add(node.place, across, offset);
    const seen: IHumanHairWitness | null = field.find(at, side, along) ??
      field.find(add(at, out, -0.0025), side, along);
    if (seen === null) return null;
    // A cell holds the mean of its hair, which may lie half a cell aside.
    return Math.abs(dot(less(seen.position, at), across)) > 0.0025 + 0.18 * Math.abs(offset)
      ? null
      : seen;
  }

  function build(
    sections: readonly ISection[],
    scale: number,
  ): IHumanHairStrip | null {
    const from: number = sections[0]!.node.arc;
    const total: number = sections[sections.length - 1]!.node.arc - from;
    const middle: ISection = sections[Math.floor(sections.length / 2)]!;
    const narrow: boolean = scale * (middle.left +
      middle.right) <
      (layer === 3 ? 0.004 : 0.009);
    const tile: number = lining
      ? chance[2]! < 0.2
        ? 1
        : 0
      : 2 * (layer - 1) + (narrow ? 1 : 0);
    const cut: number = lining ? 1 : bluntness();
    // Where the window ends, a hair of the tile has thinned as much as this one.
    const end: number = Math.min(
      1,
      1 - TAPER + TAPER * cut + (0.25 + 0.75 * cut) * (ENDS[layer]! + 0.05 * chance[3]!),
    );
    const [u0, u1, v0, v1]: readonly number[] = lining
      ? [0.15, 0.85, 0.19, 0.67]
      : layer === 1 && shingle
        ? [0.06, 0.94, 0, end]
        : shingle
          ? [0.03, 0.97, 0, end]
          : [0, 1, 0, end];
    const heads: number = side === 0
      ? 0
      : sections.filter(({ node: { arc } }: ISection): boolean => arc < HEAD).length;
    const root: number = inner && !soft ? (layer === 1 ? 0.94 : 0.80) : 0.54;
    const tip: number = 1 + (TIPS[layer]! - 1) * cut;

    const count: number = COLUMNS * sections.length;
    const places: Float64Array = new Float64Array(3 * count);
    const uvs: Float64Array = new Float64Array(2 * count);
    const colors: Float64Array = new Float64Array(3 * count);
    const normals: Float64Array = new Float64Array(3 * count);
    sections.forEach((section: ISection, j: number): void => {
      const { node, across, out }: ISection = section;
      const v: number = (node.arc - from) / total;
      const taper: number = lining ? 1
        : (root + (1 - root) * ease(0, 0.23, v)) * (1 + (tip - 1) * ease(0.54, 1, v));
      const held: boolean = j >= heads && own(node.place);
      for (const shoulder of [1, 0.82, 0.64, 0.46, 0.2]) {
        const wide: number = taper * scale * shoulder;
        let crossed: boolean = false;
        for (let k: number = 0; k < COLUMNS; ++k) {
          const x: number = 2 * k / (COLUMNS - 1) - 1;
          const offset: number = (x < 0 ? section.left : section.right) * x * wide;
          const seen: IHumanHairWitness | null = Math.abs(offset) > 0.0001 ? beside(section, offset) : null;
          const arch: number = section.arch * wide;
          let depth: number = -x * x * arch;
          if ((shingle || lining) && seen !== null) {
            const measured: number = dot(less(seen.position, node.place), out);
            depth += 0.54 * (Math.min(0.32 * arch, Math.max(-1.55 * arch, measured)) - depth);
          }
          const place: AutoMovieVector3Tuple = clear(add(add(node.place, across, offset), out, depth), 0.0004);
          if (held && !own(place)) crossed = true;
          const at: number = COLUMNS * j + k;
          places.set(place, 3 * at);
          uvs.set(locateHumanHairTile(tile, u0! + (u1! - u0!) * k / (COLUMNS - 1), v0! + (v1! - v0!) * v), 2 * at);
          const hue: AutoMovieVector3Tuple = seen?.colour ?? node.colour;
          for (let c: number = 0; c < 3; ++c)
            colors[3 * at + c] = Math.min(1, (lining ? DEEP : 1) * hue[c]! / HUMAN_HAIR_TILE_SHADE);
          normals.set(seen === null ? node.normal : face(place, seen), 3 * at);
        }
        if (!crossed) break;
      }
    });
    trim();
    level();
    for (let j: number = 0; j < sections.length; ++j)
      for (let k: number = 0; k < COLUMNS; ++k) {
        const read = (row: number, column: number): AutoMovieVector3Tuple => {
        const at: number = 3 *
            (COLUMNS * Math.min(sections.length - 1, Math.max(0, row)) +
            Math.min(COLUMNS - 1, Math.max(0, column)));
        return [places[at]!, places[at + 1]!, places[at + 2]!];
      };
        const a: AutoMovieVector3Tuple = less(read(j, k + 1), read(j, k - 1));
        const b: AutoMovieVector3Tuple = less(read(j + 1, k), read(j - 1, k));
        const { out }: ISection = sections[j]!;
        let bare: AutoMovieVector3Tuple | null = unit([
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0],
        ]);
        if (bare === null || dot(bare, out) < 0.08) {
          // What a part trimmed away has no face, and a folded card would show its back in the middle of the hair.
          if (j >= heads) return null;
          bare = out;
        }
        const at: number = 3 * (COLUMNS * j + k);
        const light: AutoMovieVector3Tuple = unit(add(
          scaled([normals[at]!, normals[at + 1]!, normals[at + 2]!], 1 - OWN), bare, OWN,
        )) ?? bare;
        normals.set(light, at);
      }
    return { rows: sections.length, positions: places, normals, uvs, colors };

    /** Draw what a head reaches over a part back along its own column to the line. */
    function trim(): void {
      for (
        let j: number = Math.min(heads, sections.length - 1) -
        1;
        j >= 0;
        --j
      )
        for (let k: number = 0; k < COLUMNS; ++k) {
          const at: number = COLUMNS * j + k;
          const below: number = at + COLUMNS;
          const far: AutoMovieVector3Tuple = [
            places[3 * at]!,
            places[3 * at + 1]!,
            places[3 * at + 2]!,
          ];
          const near: AutoMovieVector3Tuple = [
            places[3 * below]!,
            places[3 * below + 1]!,
            places[3 * below + 2]!,
          ];
          if (own(far)) continue;
          let share: number = 0;
          for (let step: number = 0.5; step > 0.01; step /= 2)
            if (own(add(near, less(far, near), share + step))) share += step;
          share = Math.max(0.02, share);
          places.set(add(near, less(far, near), share), 3 * at);
          for (let axis: number = 0; axis < 2; ++axis)
            uvs[2 * at +
              axis] =
              uvs[2 * below +
              axis]! + share * (uvs[2 * at +
              axis]! -
              uvs[2 * below +
              axis]!);
        }
    }

    /** End a hair that was cut straight across at one height over the whole card. */
    function level(): void {
      const { node, along }: ISection = sections[sections.length - 1]!;
      if (along[1] > -0.5) return;
      const most: number = 0.7 *
        (node.arc -
        sections[sections.length -
        2]!.node.arc);
      for (let k: number = 0; k < COLUMNS; ++k) {
        const at: number = 3 * (COLUMNS * (sections.length - 1) + k);
        const shift: number = (1 -
          cut) *
          Math.min(most, Math.max(-most, (node.place[1] - places[at + 1]!) / along[1]));
        for (let axis: number = 0; axis < 3; ++axis)
          places[at +
          axis]! += shift * along[axis]!;
      }
    }
  }

  /** Zero for a hair cut straight across, one for hair that thins as long as in the tile. */
  function bluntness(): number {
    let k: number = points - 1;
    const full: number = radii[points * hair + Math.floor(points / 2)]!;
    while (k > 0 && radii[points * hair + k]! < 0.5 * full) --k;
    return Math.min(1, 2 * (points - 1 - k) / (points - 1) / TAPER);
  }

  /** Direction out of the hair at a place. */
  function face(
    at: AutoMovieVector3Tuple,
    seen: IHumanHairWitness | null,
  ): AutoMovieVector3Tuple {
    const [x, y, z]: AutoMovieVector3Tuple = less(at, centre);
    const radial: AutoMovieVector3Tuple = bendHumanHairNormal(
      x,
      y,
      z,
      seen?.tilt[0] ?? 0,
      seen?.tilt[2] ?? 0,
    );
    if (!tied || seen === null) return radial;
    // Hair behind a tie has an outside of its own, and before it that of the head.
    const free: number = shell === null ? 1 : ease(ON, OFF, lift(at));
    const open: AutoMovieVector3Tuple | null = free === 0
      ? null
      : unit(seen.tilt);
    return open === null
      ? radial
      : (unit(add(scaled(open, free), radial, 1 - 0.65 * free)) ?? radial);
  }

  function clear(
    at: AutoMovieVector3Tuple,
    margin: number,
  ): AutoMovieVector3Tuple {
    if (shell === null) return at;
    const local: Float64Array = Float64Array.from(less(at, centre));
    shell.clear(local, 0, margin);
    return [
      local[0]! + centre[0],
      local[1]! + centre[1],
      local[2]! + centre[2],
    ];
  }

  /** Height of a place over the skin. */
  function lift(at: AutoMovieVector3Tuple): number {
    const local: AutoMovieVector3Tuple = less(at, centre);
    return size(local) - shell!.radius(...local);
  }

  function settle(
    at: AutoMovieVector3Tuple,
    height: number,
  ): AutoMovieVector3Tuple {
    const local: AutoMovieVector3Tuple = less(at, centre);
    return add(centre, local, (shell!.radius(...local) + height) / size(local));
  }

  /** Put the lining on the scalp, three sheets of it apart. */
  function line(
    at: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const height: number = 0.0008 + 0.0004 * Math.floor(3 * chance[2]!);
    return shell === null || at[1] < centre[1] - 0.05
      ? add(at, normal, -height)
      : settle(at, height);
  }
}

/** One place of the hair under a card. */
interface INode {
  readonly place: AutoMovieVector3Tuple;

  /** Direction out of the hair there. */
  readonly normal: AutoMovieVector3Tuple;
  readonly along: AutoMovieVector3Tuple;
  readonly colour: AutoMovieVector3Tuple;

  /** Way from the root, negative before it, metres. */
  readonly arc: number;
}

interface IFrame {
  readonly node: INode;
  readonly along: AutoMovieVector3Tuple;
  readonly across: AutoMovieVector3Tuple;
  readonly out: AutoMovieVector3Tuple;
}

/** One station of a card, metres. */
interface ISection extends IFrame {
  left: number;
  right: number;

  /** Depth of the edges under the middle. */
  arch: number;
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function add(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  share: number,
): AutoMovieVector3Tuple {
  return [a[0] + share * b[0], a[1] + share * b[1], a[2] + share * b[2]];
}

function less(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return add(a, b, -1);
}

function scaled(
  a: AutoMovieVector3Tuple,
  share: number,
): AutoMovieVector3Tuple {
  return [share * a[0], share * a[1], share * a[2]];
}

function size(a: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0], a[1], a[2]);
}

function gap(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return size(less(a, b));
}

/** What is left of a direction beside a normal. */
function flat(
  a: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return add(a, normal, -dot(a, normal));
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple | null {
  const norm: number = size(a);
  return norm < 1e-9 ? null : scaled(a, 1 / norm);
}

/** Opens the chances of a card apart from the growth of its hair. */
const CARDS: number = 0x2545f491;

/** Heights of the layers over their hair, metres: the source's 0.36, 1.55 and 3.10 mm from the middle one. */
const HEIGHTS: readonly number[] = [0, -0.00119, 0, 0.00155];

/** Half widths of cards that are no shingles, metres. The lining's is 0.65 of its 16 degrees on a skull of 90 mm. */
const HALVES: readonly number[] = [0.0163, 0.0104, 0.0074, 0.00335];

/** Width of the tip of each layer over its full one. */
const TIPS: readonly number[] = [1, 0.58, 0.34, 0.14];

/** ESTIMATE: how much farther than blunt a cut's card shows its tile, so its layers do not end alike. */
const ENDS: readonly number[] = [0, 0.05, 0.10, 0.20];

/** Share of a tile over which its hairs thin. */
const TAPER: number = 0.39;

/** Most stations of a card. The source's 24 bend too coarsely along the longest waves. */
const ROWS: number = 32;

/** ESTIMATE: largest half width of a card over its length. Its tile is drawn for a sixteenth, which short hair would need too many cards for. */
const SLIM: number = 0.1;

/** ESTIMATE: heights over the skin between which gathered hair leaves the head, metres. */
const ON: number = 0.007;
const OFF: number = 0.015;

/** ESTIMATE: how far the head of a card goes over a part before it is trimmed, metres. It closes the corner of a head that meets the line at a slant. */
const OVER: number = 0.006;

/** ESTIMATE: least height of a normal on the flat of the crown, where hair parts into a whorl. */
const TOP: number = 0.85;

/** ESTIMATE: way from the root within which a card is trimmed to a part and not narrowed beside it, metres. */
const HEAD: number = 0.012;

/** Way that a card of the lining covers, 28 degrees on the skull, metres. */
const LINED: number = 0.045;

/** Least half width, metres. */
const LEAST: number = 0.0006;

/** ESTIMATE: distance from the hairline within which roots stay soft, metres. */
const FACE: number = 0.014;

/** Brightness of the lining, that of hidden hair in Humanoit's undercoat. */
const DEEP: number = 0.73;

/** Share of its own direction in the light of a card. */
const OWN: number = 0.3;
