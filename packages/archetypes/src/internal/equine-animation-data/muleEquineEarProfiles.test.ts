import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { muleEquineEarProfiles } from "./muleEquineEarProfiles";

describe("muleEquineEarProfiles", (): void => {
  test("pools each sex's ear and withers sums before dividing", (): void => {
    // Seven males: withers 855.4 cm, ears 134.5 cm long and 68 cm wide.
    const male = muleEquineEarProfiles("male");
    assert.ok(nclose(male.length, 134.5 / 855.4, 1e-12));
    assert.ok(nclose(male.width, 68 / 855.4, 1e-12));
    // Eight females: withers 1001.2 cm, ears 159.8 cm long and 77.5 cm wide.
    const female = muleEquineEarProfiles("female");
    assert.ok(nclose(female.length, 159.8 / 1001.2, 1e-12));
    assert.ok(nclose(female.width, 77.5 / 1001.2, 1e-12));
  });
});
