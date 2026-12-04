import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionComposedEnd,
  IAutoMovieConstructionSkinCut,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieEngineConstructionComposedEnd } from "./AutoMovieEngineConstructionComposedEnd";
import { AutoMovieEngineConstructionSkinCut } from "./AutoMovieEngineConstructionSkinCut";
import { AutoMovieEngineConstructionViews } from "./AutoMovieEngineConstructionViews";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";

/**
 * What a split derives from its declared planes
 * (`IAutoMovieConstructionSplit.ICut`, `ICompose`): a child's rail as its skin
 * cut by planes written in a named frame, and from a composed end the forks on
 * the host's ring, the seam planes and every child's rail.
 */
export namespace AutoMovieEngineConstructionSplitCompose {
  /**
   * A section's frame as a basis: its planar origin and axes, the third axis `v
   * x u` signed out of the host or into the child.
   *
   * @param frame The section's frame, mm.
   * @param sign The sign that turns `v x u` to the third axis.
   * @returns The basis, or null when the frame's axes span no plane.
   */
  export function basis(
    frame: IAutoMovieConstructionSplitCompose.IBasisFrame,
    sign: 1 | -1,
  ): IAutoMovieConstructionSplitCompose.IBasis | null {
    const u: AutoMovieVector3Tuple = [frame.u[0]!, frame.u[1]!, frame.u[2]!];
    const v: AutoMovieVector3Tuple = [frame.v[0]!, frame.v[1]!, frame.v[2]!];
    const x: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(u);
    const y: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(v);
    const z: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.cross(v, u),
        sign,
      ),
    );
    if (x === null || y === null || z === null) return null;
    return {
      origin: [frame.origin[0]!, frame.origin[1]!, frame.origin[2]!],
      x,
      y,
      z,
    };
  }

  /**
   * A declared plane in kernel coordinates: metres in its frame to mm, its
   * normal made unit; null for a zero normal.
   */
  export function plane(
    declared: IAutoMovieConstructionSplit.IPlane,
    frame: IAutoMovieConstructionSplitCompose.IBasis | null,
  ): IAutoMovieConstructionSkinCut.IPlane | null {
    function carry(a: readonly number[], length: number): AutoMovieVector3Tuple {
      return frame === null
        ? [a[0]! * length, a[1]! * length, a[2]! * length]
        : AutoMovieEngineSolidVector.add(
            AutoMovieEngineSolidVector.add(
              AutoMovieEngineSolidVector.scale(frame.x, a[0]! * length),
              AutoMovieEngineSolidVector.scale(frame.y, a[1]! * length),
            ),
            AutoMovieEngineSolidVector.scale(frame.z, a[2]! * length),
          );
    }
    const normal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      carry(declared.normal, 1),
    );
    if (normal === null) return null;
    return {
      point:
        frame === null
          ? carry(declared.point, AutoMovieEngineConstructionViews.SCALE)
          : AutoMovieEngineSolidVector.add(frame.origin, carry(declared.point, AutoMovieEngineConstructionViews.SCALE)),
      normal,
    };
  }

  /**
   * A child's declared rail (`IAutoMovieConstructionSplit.ICut`), or the
   * refusal.
   *
   * @param declared The cut.
   * @param host The host end section's frame.
   * @param child The child.
   * @param samples Phases at which the cut is admitted, the band's columns.
   * @returns The cut, or the refusal naming the child.
   */
  export function cut(
    declared: IAutoMovieConstructionSplit.ICut,
    host: IAutoMovieConstructionSplitCompose.IBasis,
    child: IAutoMovieConstructionSplitCompose.IChild,
    samples: number,
  ): IAutoMovieResult<IAutoMovieConstructionSkinCut.ICut> {
    const frame: IAutoMovieConstructionSplitCompose.IBasis | null =
      declared.frame === "tree"
        ? null
        : declared.frame === "host"
          ? host
          : child.basis;
    const planes: IAutoMovieConstructionSkinCut.IPlane[] = [];
    for (const p of declared.planes) {
      const made: IAutoMovieConstructionSkinCut.IPlane | null = plane(p, frame);
      if (made === null)
        return {
          success: false,
          reason: `the child face ${child.name}'s cut has a plane without a normal`,
        };
      planes.push(made);
    }
    const made: ReturnType<typeof AutoMovieEngineConstructionSkinCut.create> = AutoMovieEngineConstructionSkinCut.create({
      surface: child.surface,
      planes,
      ...(declared.round === undefined
        ? {}
        : { round: declared.round * AutoMovieEngineConstructionViews.SCALE }),
      into: child.into,
      stations: child.stations,
      samples,
    });
    return !made.success
      ? {
          success: false,
          reason: `the child face ${child.name}'s cut: ${made.reason}`,
        }
      : made;
  }

  /**
   * Derive a composed end (`IAutoMovieConstructionSplit.ICompose`), or the
   * refusal.
   *
   * Each child's section is its skin cut by the end plane; the composition
   * gives each pair's forks and seam plane
   * (`AutoMovieEngineConstructionComposedEnd`). Seam `j`'s host phases are the
   * two crossings of its plane with the host's end ring, `a` where the ring
   * passes to the lower children's side and `b` where it returns, moved by
   * whole turns so that each seam encloses the one before. Each child's rail is
   * its skin cut by the end plane and its seam planes, each moved along the
   * child's axis by its rail distance.
   *
   * @param input The declaration, the host's ring and frame, the children and
   *   the band's columns.
   * @returns The derived members, or the refusal.
   */
  export function derive(
    input: IAutoMovieConstructionSplitCompose.IDeriveInput,
  ): IAutoMovieResult<IAutoMovieConstructionSplitCompose.IDerived> {
    const { compose, host, children, count }: typeof input = input;
    const turn: number = 2 * Math.PI;
    const declared: IAutoMovieConstructionSkinCut.IPlane | null = plane(
      compose.plane,
      compose.frame === "tree" ? null : host.basis,
    );
    if (declared === null)
      return {
        success: false,
        reason: "the composed end's plane has no normal",
      };
    // Bound after the refusal, so the hoisted readers below see a present
    // plane.
    const end: IAutoMovieConstructionSkinCut.IPlane = declared;

    // Each child's section in the end plane.
    const sections: IAutoMovieConstructionComposedEnd.ISection[] = [];
    for (const child of children) {
      const across: ReturnType<typeof AutoMovieEngineConstructionSkinCut.create> = AutoMovieEngineConstructionSkinCut.create(
        {
          surface: child.surface,
          planes: [end],
          into: child.into,
          stations: child.stations,
          samples: count,
        },
      );
      if (!across.success)
        return {
          success: false,
          reason: `the child face ${child.name}'s section is not admitted in the end plane: ${across.reason}`,
        };
      const section = AutoMovieEngineConstructionComposedEnd.section(
        child.name,
        child.surface,
        across.value,
        child.into,
        count,
      );
      if (!section.success) return section;
      sections.push(section.value);
    }
    const result = AutoMovieEngineConstructionComposedEnd.create({
      point: end.point,
      normal: end.normal,
      sections,
      samples: count,
    });
    if (!result.success) return result;
    const composition: IAutoMovieConstructionComposedEnd.IComposition =
      result.value;

    // Each seam's forks on the host's ring: where its plane crosses the ring.
    function ring(phi: number): AutoMovieVector3Tuple {
      const p: readonly number[] = host.surface.jet(host.station, phi).p;
      return [p[0]!, p[1]!, p[2]!];
    }
    const m: number = 8 * count;
    const seams: [number, number][] = [];
    for (const [j, seam] of composition.seams.entries()) {
      function side(phi: number): number {
        return AutoMovieEngineSolidVector.dot(
          seam.normal,
          AutoMovieEngineSolidVector.sub(ring(phi), seam.forks[0].point),
        );
      }
      const values: number[] = Array.from(
        { length: m },
        (_: unknown, k: number): number => side((turn * k) / m),
      );
      const falls: number[] = [];
      const rises: number[] = [];
      for (let k: number = 0; k < m; ++k) {
        const [here, next]: [number, number] = [
          values[k]!,
          values[(k + 1) % m]!,
        ];
        if (here > 0 === next > 0) continue;
        let [lo, hi]: [number, number] = [(turn * k) / m, (turn * (k + 1)) / m];
        for (let step: number = 0; step < 200; ++step) {
          const mid: number = (lo + hi) / 2;
          if (mid === lo || mid === hi) break;
          if (side(mid) > 0 === here > 0) lo = mid;
          else hi = mid;
        }
        (here > 0 ? falls : rises).push(hi);
      }
      if (falls.length !== 1 || rises.length !== 1)
        return {
          success: false,
          reason: `seam ${j}'s plane crosses the host's end ring ${falls.length + rises.length} times, not twice`,
        };
      let a: number = falls[0]!;
      if (j > 0) {
        const before: [number, number] = seams[j - 1]!;
        a -= turn * Math.ceil((a - before[0]) / turn);
        if (a === before[0]) a -= turn;
      } else if (a > Math.PI) a -= turn;
      let b: number = rises[0]!;
      b += turn * Math.ceil((a - b) / turn);
      if (b === a) b += turn;
      if (
        j > 0 &&
        (b <= seams[j - 1]![1] || seams[j - 1]![0] - a >= turn || b >= a + turn)
      )
        return {
          success: false,
          reason: `seam ${j}'s forks on the host's end ring, phases [${a}, ${b}], do not enclose seam ${j - 1}'s [${seams[j - 1]![0]}, ${seams[j - 1]![1]}]`,
        };
      seams.push([a, b]);
    }

    // The host's end ring against the composed outline, in the end plane: a band spans what stands between them, so a ring farther
    // from the outline than the shortest band is long is refused; beyond that the band's columns would run more across the children
    // than along them.
    let [most, sum]: [number, number] = [0, 0];
    for (let k: number = 0; k < m; ++k) {
      const d: number = composition.outline.distance(ring((turn * k) / m));
      most = Math.max(most, d);
      sum += d;
    }
    const least: number = Math.min(
      ...children.map(
        (child: IAutoMovieConstructionSplitCompose.IChild): number =>
          child.rail,
      ),
    );
    if (most > least)
      return {
        success: false,
        reason: `the host's end ring stands up to ${most} mm (mean ${sum / m} mm) from the composed outline in the end plane, more than the band's length ${least} mm`,
      };

    // Each child's boundary in the composition: its skin cut by the end plane and its seam planes where they stand.
    function wedge(
      i: number,
      shift: AutoMovieVector3Tuple,
    ): IAutoMovieConstructionSkinCut.IPlane[] {
      const planes: IAutoMovieConstructionSkinCut.IPlane[] = [
        {
          point: AutoMovieEngineSolidVector.add(end.point, shift),
          normal: end.normal,
        },
      ];
      if (i > 0)
        planes.push({
          point: AutoMovieEngineSolidVector.add(composition.seams[i - 1]!.forks[0].point, shift),
          normal: composition.seams[i - 1]!.normal,
        });
      if (i < composition.seams.length)
        planes.push({
          point: AutoMovieEngineSolidVector.add(composition.seams[i]!.forks[0].point, shift),
          normal: AutoMovieEngineSolidVector.scale(composition.seams[i]!.normal, -1),
        });
      return planes;
    }
    const bounds: IAutoMovieConstructionSkinCut.ICut[] = [];
    for (const [i, child] of children.entries()) {
      const made: ReturnType<typeof AutoMovieEngineConstructionSkinCut.create> = AutoMovieEngineConstructionSkinCut.create(
        {
          surface: child.surface,
          planes: wedge(i, [0, 0, 0]),
          into: child.into,
          stations: child.stations,
          samples: count,
        },
      );
      if (!made.success)
        return {
          success: false,
          reason: `the child face ${child.name}'s boundary in the composition: ${made.reason}`,
        };
      bounds.push(made.value);
    }

    // Each seam's valley: where the union of the two children crosses the seam plane, the deeper of the two children's own cuts by
    // that plane at each place along the chord between the forks, read at the seam's inner columns' shares of that chord.
    const q: number = count / 4;
    const valleys: [number, number][][] = [];
    for (const [j, seam] of composition.seams.entries()) {
      const A: AutoMovieVector3Tuple = ring(seams[j]![0]);
      const span: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
        AutoMovieEngineSolidVector.sub(ring(seams[j]![1]), A),
      );
      if (span === null)
        return {
          success: false,
          reason: `seam ${j}'s forks on the host's end ring coincide`,
        };
      // Bound after the refusal, so the hoisted readers below see a present
      // axis.
      const e1: AutoMovieVector3Tuple = span;
      const across: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
        AutoMovieEngineSolidVector.sub(
          seam.heading,
          AutoMovieEngineSolidVector.scale(
            e1,
            AutoMovieEngineSolidVector.dot(seam.heading, e1),
          ),
        ),
      );
      if (across === null)
        return {
          success: false,
          reason: `seam ${j}'s bisector runs along its chord on the host's end ring`,
        };
      const e2: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.dot(across, end.normal) < 0
        ? AutoMovieEngineSolidVector.scale(across, -1)
        : across;
      function place(p: readonly number[]): [number, number] {
        const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
          [p[0]!, p[1]!, p[2]!],
          A,
        );
        return [
          AutoMovieEngineSolidVector.dot(d, e1),
          AutoMovieEngineSolidVector.dot(d, e2),
        ];
      }
      const ends: [number, number] = [
        place(seam.forks[0].point)[0],
        place(seam.forks[1].point)[0],
      ];
      /*
       * One child's cut by the seam plane as a depth at a place along the
       * chord, by bisection on its phase over its covered arc.
       */
      function depth(
        i: number,
        which: 0 | 1,
      ): IAutoMovieResult<(along: number) => number> {
        const child: IAutoMovieConstructionSplitCompose.IChild = children[i]!;
        const [pa, pb]: [number, number] = [
          seam.forks[0].phases[which],
          seam.forks[1].phases[which],
        ];
        function free(psi: number): boolean {
          return composition.lobes[i]!.some(
            ([from, to]: [number, number]): boolean => {
              const x: number = (((psi - from) % turn) + turn) % turn;
              return x > 0 && x < to - from;
            },
          );
        }
        // The arc from fork 0 to fork 1 that no lobe holds, by increasing or by decreasing phase.
        const up: number = pa + ((((pb - pa) % turn) + turn) % turn);
        const to: number = free((pa + up) / 2) ? up - turn : up;
        function at(psi: number): [number, number] {
          return place(child.surface.jet(bounds[i]!.at(psi)[0], psi).p);
        }
        if (
          !(Math.sign(at(to)[0] - at(pa)[0]) === Math.sign(ends[1] - ends[0]))
        )
          return {
            success: false,
            reason: `the child face ${child.name}'s cut by seam ${j}'s plane does not run from fork to fork`,
          };
        function read(along: number): number {
          let [lo, hi]: [number, number] = [pa, to];
          for (let step: number = 0; step < 200; ++step) {
            const mid: number = (lo + hi) / 2;
            if (mid === lo || mid === hi) break;
            if (at(mid)[0] < along === ends[0] < ends[1]) lo = mid;
            else hi = mid;
          }
          return at((lo + hi) / 2)[1];
        }
        return { success: true, value: read };
      }
      const lower = depth(j, 0);
      const upper = depth(j + 1, 1);
      if (!lower.success) return lower;
      if (!upper.success) return upper;
      const knots: [number, number][] = [];
      for (let i: number = 1; i < q; ++i) {
        const along: number = ends[0] + ((ends[1] - ends[0]) * i) / q;
        knots.push([along, Math.max(lower.value(along), upper.value(along))]);
      }
      // Where the host's ring is not the outline its forks stand outside the composition's on the same line, and the seam runs
      // through the composition's forks too; a fork within 1e-9 mm of the ring's, rounding of the two solves, is the ring's own.
      const chord: number = place(ring(seams[j]![1]))[0];
      const forks: [number, number][] = seam.forks.map(
        (f: IAutoMovieConstructionComposedEnd.IFork): [number, number] =>
          place(f.point),
      );
      const ordered: [number, number][] = [forks[0]!, ...knots, forks[1]!];
      if (ends[0] >= ends[1]) ordered.reverse();
      valleys.push(
        ordered.filter(
          ([along]: [number, number], k: number): boolean =>
            (k !== 0 && k !== ordered.length - 1) ||
            (along > 1e-9 && along < chord - 1e-9),
        ),
      );
    }

    // Each child's rail: the end plane and its seam planes, each moved along the child's axis by its rail distance, so the rail is the
    // child's boundary in the composition moved along its stations.
    const cuts: IAutoMovieConstructionSkinCut.ICut[] = [];
    for (const [i, child] of children.entries()) {
      const shift: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
        sections[i]!.axis,
        child.rail,
      );
      const planes: IAutoMovieConstructionSkinCut.IPlane[] = wedge(i, shift);
      const made: ReturnType<typeof AutoMovieEngineConstructionSkinCut.create> = AutoMovieEngineConstructionSkinCut.create(
        {
          surface: child.surface,
          planes,
          ...(compose.round === undefined ? {} : { round: compose.round * AutoMovieEngineConstructionViews.SCALE }),
          into: child.into,
          stations: child.stations,
          samples: count,
        },
      );
      if (!made.success)
        return {
          success: false,
          reason: `the child face ${child.name}'s rail: ${made.reason}`,
        };
      cuts.push(made.value);
    }
    const derived: IAutoMovieConstructionSplitCompose.IDerived = {
      seams,
      headings: composition.seams.map(
        (seam: IAutoMovieConstructionComposedEnd.ISeam): AutoMovieVector3Tuple => seam.heading,
      ),
      valleys,
      host: { max: most, mean: sum / m },
      cuts,
      composition,
    };
    return { success: true, value: derived };
  }

}
