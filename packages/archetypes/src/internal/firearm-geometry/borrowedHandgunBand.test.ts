import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { borrowedHandgunBand } from "./borrowedHandgunBand";

describe("borrowedHandgunBand", (): void => {
  test("lends the pistols' range and unit unchanged, provisional", (): void => {
    const band = borrowedHandgunBand(AutoMovieArchetypeBand.metres(0.12, 0.2, "Glock's spec sheet"), "barrel length");
    assert.equal(band.unit, "m");
    assert.equal(band.minimum, 0.12);
    assert.equal(band.maximum, 0.2);
    assert.equal(band.provisional, true);
  });

  test("names what is borrowed, the lender's source and the search that found no own figure", (): void => {
    const band = borrowedHandgunBand(AutoMovieArchetypeBand.of("kg", 0.6, 1.1, "makers' pages"), "unloaded mass");
    assert(band.source.startsWith("borrowed from the self-loading pistols' unloaded mass (makers' pages)"), band.source);
    assert(band.source.includes("no revolver's or flintlock pistol's was found"), band.source);
    assert(band.source.includes("searched: "), band.source);
  });
});
