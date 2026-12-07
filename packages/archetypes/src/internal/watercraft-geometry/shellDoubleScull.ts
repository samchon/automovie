import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { DOUBLE_SCULL_DECK } from "./DOUBLE_SCULL_DECK";
import { DOUBLE_SCULL_FLOOR } from "./DOUBLE_SCULL_FLOOR";
import { DOUBLE_SCULL_PAINT } from "./DOUBLE_SCULL_PAINT";
import { DOUBLE_SCULL_RIM } from "./DOUBLE_SCULL_RIM";
import { DOUBLE_SCULL_WALL } from "./DOUBLE_SCULL_WALL";
import type { DoubleScullBuilder } from "./DoubleScullBuilder";
import type { IDoubleScullShellSection } from "./IDoubleScullShellSection";

/**
 * Loft thin polygonal walls along one shared section family, with deck caps
 * outside the two footwells.
 */
export function shellDoubleScull(builder: DoubleScullBuilder, length: number, beam: number): void {
  const sections: readonly IDoubleScullShellSection[] = [
    { z: -length / 2, width: 0.008, bottom: 0.072 },
    { z: -length * 0.37, width: beam * 0.38, bottom: -0.055 },
    { z: -length * 0.22, width: beam, bottom: DOUBLE_SCULL_FLOOR },
    { z: length * 0.22, width: beam, bottom: DOUBLE_SCULL_FLOOR },
    { z: length * 0.38, width: beam * 0.56, bottom: -0.055 },
    { z: length / 2, width: 0.008, bottom: 0.072 },
  ];
  function wall(
    s: IDoubleScullShellSection,
    inset: boolean,
  ): IAutoMovieVector3[] {
    const half: number = s.width / 2;
    const w: number = inset ? half * 0.92 : half;
    const floor: number = s.bottom + (inset ? DOUBLE_SCULL_WALL : 0);
    const chine: number = inset ? DOUBLE_SCULL_WALL : 0;
    return [
      AutoMovieEngineVector3.create(-w * 1.1, DOUBLE_SCULL_RIM, s.z),
      AutoMovieEngineVector3.create(-w, chine, s.z),
      AutoMovieEngineVector3.create(-w * 0.57, floor, s.z),
      AutoMovieEngineVector3.create(w * 0.57, floor, s.z),
      AutoMovieEngineVector3.create(w, chine, s.z),
      AutoMovieEngineVector3.create(w * 1.1, DOUBLE_SCULL_RIM, s.z),
    ];
  }
  const rings = sections.map((s: IDoubleScullShellSection) => ({
    inner: wall(s, true),
    outer: wall(s, false),
  }));
  rings.reduce((a, b, k: number) => {
    const i: number = k - 1;
    for (let j: number = 0; j < a.outer.length - 1; j++)
      builder.convex(
        `shell-${i}-${j}`,
        [a, b].flatMap((r): IAutoMovieVector3[] => [...r.outer.slice(j, j + 2), ...r.inner.slice(j, j + 2)]),
        undefined,
        { color: DOUBLE_SCULL_PAINT },
      );
    // The footwells, between the third and fourth sections, stay open.
    if (i !== 2)
      builder.convex(
        `deck-${i}`,
        [a, b]
          .flatMap((r): IAutoMovieVector3[] => [...r.outer.slice(0, 1), ...r.outer.slice(5)])
          .flatMap((point: IAutoMovieVector3): IAutoMovieVector3[] => [point, { ...point, y: point.y - DOUBLE_SCULL_WALL }]),
        undefined,
        { color: DOUBLE_SCULL_DECK },
      );
    return b;
  });
}
