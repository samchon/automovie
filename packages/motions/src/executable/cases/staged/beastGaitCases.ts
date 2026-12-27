import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { animalGait } from "../../../internal/test/staging/animalGait";
import type { AutoMovieMotionAnimal } from "../../../templates/locomotion/walking/AutoMovieMotionAnimal";
import type { IStagedCase } from "./IStagedCase";
import { beastCase } from "./beastCase";
import { leggedWay } from "./leggedWay";
import { placeBeast } from "./placeBeast";

/** Animals with any number of feet go in every named gait, each on the animals that have it. */
export function beastGaitCases(): readonly IStagedCase[] {
  return Object.entries(GOES).flatMap(([name, { kinds, passes }]) => kinds.map((kind) => goes(name as AutoMovieMotionAnimal.IGaitName, kind, passes)));
}

function goes(name: AutoMovieMotionAnimal.IGaitName, kind: placeBeast.Kind, passes: number): IStagedCase {
  return beastCase(`gait-${name}-${kind}`, {
    beasts: () => ({ goer: placeBeast(kind) }),
    does: ({ goer: { animal, size } }) => {
      const gait = { ...animalGait(name, size), passes };
      // The size and the weight say how long it goes, so the case ends a little after the act.
      return { statements: [...leggedWay({ animal, ...gait }), { ...after("rests", at(`${animal.body.id} goes/end`), 0.3), location: here() }] };
    },
  });
}

const GOES: Readonly<Record<AutoMovieMotionAnimal.IGaitName, { readonly kinds: readonly placeBeast.Kind[]; readonly passes: number }>> = {
  walk: { kinds: ["horse", "cob", "foal"], passes: 3 },
  stroll: { kinds: ["dog", "cat"], passes: 4 },
  plod: { kinds: ["ox"], passes: 3 },
  pace: { kinds: ["camel"], passes: 3 },
  trot: { kinds: ["horse", "cob", "dog"], passes: 5 },
  amble: { kinds: ["horse"], passes: 5 },
  canter: { kinds: ["horse", "cob"], passes: 5 },
  gallop: { kinds: ["horse", "dog"], passes: 6 },
  limp: { kinds: ["horse", "dog"], passes: 3 },
  "rein-back": { kinds: ["horse"], passes: 3 },
  "two-track": { kinds: ["horse"], passes: 4 },
  draught: { kinds: ["ox", "horse"], passes: 3 },
  stalk: { kinds: ["cat"], passes: 2 },
  sideways: { kinds: ["crab"], passes: 4 },
  tripod: { kinds: ["insect"], passes: 6 },
  tetrapod: { kinds: ["spider"], passes: 4 },
  wave: { kinds: ["myriapod"], passes: 4 },
  strut: { kinds: ["bird"], passes: 5 },
};
