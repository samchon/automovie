import {
  AutoMovieEngineViewSection,
  AutoMovieEngineViewSectionConic,
} from "@automovie/engine";
import type { IAutoMoviePolarSector, IAutoMovieViewSection } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("view section conics", () => {
  test("certifies authored section conics across orientation and extreme scales", (): void => {
    const k: number = Math.SQRT2 - 1;
    const shoulder: [number, number, number, number] = [k, k, k, k];
    const aspects: number[] = [1, 2, 4, 8, 16, 32, 64];
    const orientations: boolean[] = [false, true];
    const scales: number[] = [0.001, 1, 1000];
    for (const aspect of aspects)
      for (const swap of orientations)
        for (const scale of scales) {
          const a: number = scale * (swap ? aspect : 1);
          const b: number = scale * (swap ? 1 : aspect);
          const label: string = `aspect ${aspect} swap ${swap} scale ${scale}`;
          const section: IAutoMovieViewSection.ISection =
            AutoMovieEngineViewSection.of({ extents: [a, b, a, b] }, shoulder);
          let radiusError: number = 0;
          let implicitError: number = 0;
          let inverted: number = 0;
          for (let i: number = 0; i < 512; i++) {
            const phi: number = (2 * Math.PI * (i + 0.37)) / 512;
            // The reader refuses a phase it cannot read, so every angle reads.
            const [r, first, second]: IAutoMoviePolarSector.Jet =
              AutoMovieEngineViewSection.radius(section, phi);
            const cosine: number = Math.cos(phi);
            const sine: number = Math.sin(phi);
            radiusError = Math.max(
              radiusError,
              Math.abs(r - 1 / Math.hypot(cosine / a, sine / b)),
            );
            implicitError = Math.max(
              implicitError,
              Math.abs(((r * cosine) / a) ** 2 + ((r * sine) / b) ** 2 - 1),
            );
            const turn: number = r * r + 2 * first * first - r * second;
            if (
              turn <
              -64 *
                Number.EPSILON *
                (r * r + 2 * first * first + Math.abs(r * second))
            )
              inverted++;
          }
          assert(
            nclose(radiusError, 0, 1e-7 * Math.min(a, b)),
            `${label} radius`,
          );
          assert(nclose(implicitError, 0, 3e-7), `${label} implicit`);
          assert.deepStrictEqual(inverted, 0, `${label} inward`);
          for (let g: number = 0; g < 4; g++) {
            const radius: number = AutoMovieEngineViewSection.radius(
              section,
              (g * Math.PI) / 2,
            )[0];
            assert(
              nclose(
                radius,
                g % 2 === 0 ? a : b,
                64 * Number.EPSILON * Math.max(a, b),
              ),
              `${label} extreme ${g}`,
            );
          }
          assert.deepStrictEqual(
            [section.box.extents[0], section.box.extents[1]],
            [a, b],
            `${label} input extents`,
          );
          assert(
            section.shoulders.every((r: number): boolean => r === k),
            `${label} input shoulders`,
          );
        }

    const angle: number = Math.PI / 16;
    function correctionAt(station: number): number {
      const section: IAutoMovieViewSection.ISection =
        AutoMovieEngineViewSection.bare(
          { extents: [1, 1 + station, 1, 1] },
          shoulder,
        );
      assert.deepStrictEqual(
        section.conics.failure,
        null,
        `admission ${station}`,
      );
      return (
        AutoMovieEngineViewSection.radius(section, angle)[0] -
        1 / Math.hypot(Math.cos(angle), Math.sin(angle) / (1 + station))
      );
    }
    for (const step of [1e-7, 5e-8, 2.5e-8]) {
      const middle: number = correctionAt(0);
      const left: number =
        (3 * middle - 4 * correctionAt(-step) + correctionAt(-2 * step)) /
        (2 * step);
      const right: number =
        (-3 * middle + 4 * correctionAt(step) - correctionAt(2 * step)) /
        (2 * step);
      assert(
        Math.abs(left - right) <=
          (256 * Number.EPSILON) / step + 32 * step * step,
        `station tangent ${step}`,
      );
    }

    const asymmetric: IAutoMovieViewSection.ISection =
      AutoMovieEngineViewSection.bare(
        { extents: [20, 20, 20, 20] },
        [0.55, 0.4, 0.35, 0.25],
      );
    const kappa: number = Math.min(
      1 / (40 * (0.55 / (1 - 0.55)) ** 2),
      1 / (40 * (0.25 / (1 - 0.25)) ** 2),
    );
    const limit: IAutoMoviePolarSector.Jet = [20, 0, 20 - 400 * kappa];
    for (const step of [1e-20, 1e-30, 1e-100]) {
      const actual: IAutoMoviePolarSector.Jet = AutoMovieEngineViewSection.radius(
        asymmetric,
        -step,
      );
      actual.forEach((v: number, i: number): void => {
        assert(
          Math.abs(v - limit[i]!) <= 1e-6 * 20,
          `negative phase ${step} component ${i}`,
        );
      });
    }

    assert.deepStrictEqual(asymmetric.girth, 0, "bare girth");
    assert.deepStrictEqual(
      AutoMovieEngineViewSectionConic.geometryFault(asymmetric),
      null,
      "bare geometry admission",
    );
    const length: number | null = AutoMovieEngineViewSection.length(asymmetric);
    assert(length !== null, "same source measured girth");
    const measured: IAutoMovieViewSection.ISection = {
      ...asymmetric,
      girth: length!,
    };
    assert.deepStrictEqual(
      AutoMovieEngineViewSectionConic.fault(measured),
      null,
      "same source measured admission",
    );
    for (const girth of [0, -1, Infinity])
      assert(
        AutoMovieEngineViewSectionConic.fault({ ...measured, girth }) !== null,
        `reject measured girth ${girth}`,
      );
  });

  test("distinguishes a bare section from a malformed full section at its physical limits", (): void => {
    const box: IAutoMovieViewSection.IBox = { extents: [20, 15, 20, 15] };
    const e: number = AutoMovieEngineViewSection.ELLIPSE;
    const shoulders: [number, number, number, number] = [e, e, e, e];

    const bare: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.bare(
      box,
      shoulders,
    );
    assert.deepStrictEqual(bare.girth, 0, "bare girth is unmeasured");
    assert.deepStrictEqual(
      bare.diagonals,
      [0, 0, 0, 0],
      "bare diagonals are unmeasured",
    );
    assert.deepStrictEqual(
      AutoMovieEngineViewSectionConic.geometryFault(bare),
      null,
      "a bare ellipse source is admitted",
    );

    const full: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.of(
      box,
      shoulders,
    );
    assert(
      full.girth > 0 && full.girth !== Infinity,
      "a full section measures a positive finite girth",
    );
    assert.deepStrictEqual(
      AutoMovieEngineViewSectionConic.fault(full),
      null,
      "a full ellipse section is admitted",
    );

    assert(
      AutoMovieEngineViewSectionConic.fault({ ...full, girth: Infinity })?.includes(
        "no admitted finite quadrature",
      ) === true,
      "an unadmitted measured girth is refused",
    );
    assert(
      AutoMovieEngineViewSectionConic.fault({ ...full, girth: 0 }) !== null,
      "a zero measured girth is refused",
    );
    assert.deepStrictEqual(
      AutoMovieEngineViewSectionConic.geometryFault(full),
      null,
      "the same source's geometry is admitted",
    );

    assert(
      AutoMovieEngineViewSectionConic.geometryFault(
        AutoMovieEngineViewSection.bare(box, [1.5, e, e, e]),
      ) !== null,
      "a broken bare source keeps its fault",
    );
  });
});
