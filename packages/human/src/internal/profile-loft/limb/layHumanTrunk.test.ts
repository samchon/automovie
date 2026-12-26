import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;
const TURNS: readonly number[] = [-90, -45, 0, 45, 90];

/** The widest neck base on a heavy trunk, and the narrowest on a slight one. */
const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ["heavyMan", HUMAN_TEST_PEOPLE.heavyMan.params],
  ["eli", HUMAN_CAST.eli!.parameters],
];

/** Greatest distance of two skins at the same places and turns. */
function apart(a: IHumanLimbTube["at"], b: IHumanLimbTube["at"], from: number, to: number): { off: number; place: number } {
  let [off, worst]: [number, number] = [0, from];
  for (let place: number = from; place <= to; place += 0.05) for (const turn of TURNS) {
    const [p, q]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [a(place, turn), b(place, turn)];
    const one: number = Math.max(...p.map((value, k) => Math.abs(value - q[k]!)));
    if (one > off) [off, worst] = [one, place];
  }
  return { off, place: worst };
}

describe.each(PEOPLE)("layHumanTrunk of %s", (_, params): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
  let laid: { readonly trunk: IHumanTrunk; readonly whole: IHumanLimbTube } | undefined;
  const fit = ({ way }: IHumanTrunk, form: IHumanLimbForm): IHumanLimbTube =>
    prepareHumanLimbTube(form, way, [0, 0, 1], body, undefined, undefined, true);
  const lay = (): NonNullable<typeof laid> => {
    if (!laid) {
      const trunk: IHumanTrunk = layHumanTrunk(joints, body);
      laid = { trunk, whole: fit(trunk, trunk.form) };
    }
    return laid;
  };

  test("gives the head the same neck as the trunk", (): void => {
    const { trunk: { neck, way }, whole } = lay();
    const joint: number = way.length - 2;
    const { off, place } = apart(neck.at, (at, turn) => whole.at(joint + at, turn), 0, 1);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}`);
  });

  test("keeps the trunk below the neck whatever breadth the neck base tries", (): void => {
    const { trunk, whole } = lay();
    const { stations }: IHumanLimbForm = trunk.form;
    // The section over the chest is the last one that no girth of the neck sizes.
    const chest: number = stations.findIndex(({ section }) => section === "chest");
    // Another trial of the tape moves only the sections whose two sides the median sets.
    const trial: IHumanLimbForm = {
      ...trunk.form,
      stations: stations.map((station) => typeof station.median?.behind === "undefined" ? station : { ...station, ratio: 0.9 * station.ratio }),
    };
    const { off, place } = apart(whole.at, fit(trunk, trial).at, stations[0]!.place, stations[chest]!.place);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}`);
  });
});
