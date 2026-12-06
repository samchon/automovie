import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { SWORD_BANDS } from "../blade-geometry/SWORD_BANDS";
import { HOLSTER_BLADE_FIT } from "./HOLSTER_BLADE_FIT";
import { HOLSTER_WULFLUND_SOURCE } from "./HOLSTER_WULFLUND_SOURCE";
import { fitHolsterToBladeKind } from "./fitHolsterToBladeKind";

describe("fitHolsterToBladeKind", (): void => {
  for (const kind of ["sabre", "katana", "rapier", "dagger", "knife"] satisfies ("sabre" | "katana" | "rapier" | "dagger" | "knife")[])
    test(`widens the ${kind}'s blade bands by the maker's fit and cites both sources`, (): void => {
      const {
        bladeLength,
        bladeWidth,
      }: Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, IAutoMovieArchetypeBand>>> =
        SWORD_BANDS[kind];
      assert.ok(bladeLength !== undefined && bladeWidth !== undefined, "a banded blade");
      const fitted: AutoMovieArchetypeHolster.Fitted = fitHolsterToBladeKind(kind);
      const rows: readonly [
        IAutoMovieArchetypeBand | undefined,
        IAutoMovieArchetypeBand,
        number,
      ][] = [
        [fitted.length, bladeLength, HOLSTER_BLADE_FIT.length],
        [fitted.width, bladeWidth, HOLSTER_BLADE_FIT.width],
      ];
      for (const [band, blade, fit] of rows) {
        assert.ok(band !== undefined);
        assert.equal(band.unit, "m");
        assert.ok(Math.abs(band.minimum - (blade.minimum + fit)) < 1e-12);
        assert.ok(Math.abs(band.maximum - (blade.maximum + fit)) < 1e-12);
        assert.equal(band.provisional, blade.provisional);
        assert.equal(band.source, `${HOLSTER_WULFLUND_SOURCE}, on ${blade.source}`);
      }
    });
});
