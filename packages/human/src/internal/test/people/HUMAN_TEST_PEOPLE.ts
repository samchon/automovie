import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_AVERAGE_PARAMETERS } from "../../parameter-resolution/HUMAN_AVERAGE_PARAMETERS";
import type { IHumanTestPerson } from "./IHumanTestPerson";
import { createHumanTestPerson } from "./createHumanTestPerson";

/**
 * The people on whom a law of the body is tested. A law that holds for the average person
 * only fails on one of the others.
 */
export const HUMAN_TEST_PEOPLE = {
  averageWoman: { mass: HUMAN_MEASURE_TABLE.female.mass[0]!, params: HUMAN_AVERAGE_PARAMETERS.female },
  averageMan: { mass: HUMAN_MEASURE_TABLE.male.mass[0]!, params: HUMAN_AVERAGE_PARAMETERS.male },
  smallWoman: createHumanTestPerson({ sex: "female", percentiles: { stature: 0.01, mass: 0.01 } }),
  largeWoman: createHumanTestPerson({ sex: "female", percentiles: { stature: 0.99, mass: 0.99 } }),
  smallMan: createHumanTestPerson({ sex: "male", percentiles: { stature: 0.01, mass: 0.01 } }),
  largeMan: createHumanTestPerson({ sex: "male", percentiles: { stature: 0.99, mass: 0.99 } }),
  child: createHumanTestPerson({ sex: "female", measures: { stature: 1000 } }),
  heavyMan: createHumanTestPerson({ sex: "male", measures: { stature: 1750, mass: 200 } }),
  unequalWoman: createHumanTestPerson({ sex: "female", percentiles: { stature: 0.3 }, apart: 0.04 }),
} as const satisfies Readonly<Record<string, IHumanTestPerson>>;
