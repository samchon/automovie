import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { IWornPropDrawPrepareResult } from "./IWornPropDrawPrepareResult";
import { WORN_PROP_DRAW_BANDS } from "./WORN_PROP_DRAW_BANDS";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";
import { prepareWornPropDraw } from "./prepareWornPropDraw";

describe("prepareWornPropDraw", (): void => {
  for (const kind of ["watch", "hat", "spectacles", "helmet"] as const satisfies readonly WornPropDrawKind[])
    test(`draws every ${kind} dimension inside its band`, (): void => {
      const { d }: IWornPropDrawPrepareResult<"wear"> = prepareWornPropDraw<"wear">(
        kind,
        {},
        11,
      );
      for (const dimension of ["width", "depth", "height", "mass"] as const satisfies readonly WornPropDrawDimension[]) {
        const band: IAutoMovieArchetypeBand = WORN_PROP_DRAW_BANDS[kind][dimension];
        assert.ok(
          d[dimension] >= band.minimum && d[dimension] <= band.maximum,
          `${dimension} ${d[dimension]}`,
        );
      }
    });

  test("keeps a caller's in-band dimension and draws the rest", (): void => {
    const { d }: IWornPropDrawPrepareResult<"wear"> = prepareWornPropDraw<"wear">(
      "watch",
      { width: 0.036 },
      3,
    );
    assert.equal(d.width, 0.036);
    // The Casio's height and mass are read single values.
    assert.equal(d.height, 0.0085);
    assert.equal(d.mass, 0.021);
  });

  test("refuses a dimension outside its band", (): void => {
    assert.throws(
      (): void => {
        prepareWornPropDraw<"wear">("watch", { width: 0.5 });
      },
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.archetype === "wearable" &&
        error.axis === "width",
    );
  });
});
