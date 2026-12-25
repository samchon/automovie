/**
 * The people of the tests, each by the few measures that make the person: mm, and the
 * mass in kg. `human` completes them. A person stated by a percentile follows the
 * survey table, and one stated by measures keeps them.
 *
 * A law that holds for the average person only fails on one of the first nine. The
 * people after them are those on whom the staged cases of `motions` were judged. Their
 * measures are of the ANSUR 1988 survey (Gordon et al. 1989, NATICK/TR-89/044): the
 * average person of each sex, or a measure at its 1st or 99th percentile, given the
 * stature and the mass stated beside it.
 */
export const PEOPLE = {
  averageWoman: { sex: "female" },
  averageMan: { sex: "male" },
  smallWoman: { sex: "female", percentiles: { stature: 0.01, mass: 0.01 } },
  largeWoman: { sex: "female", percentiles: { stature: 0.99, mass: 0.99 } },
  smallMan: { sex: "male", percentiles: { stature: 0.01, mass: 0.01 } },
  largeMan: { sex: "male", percentiles: { stature: 0.99, mass: 0.99 } },
  child: { sex: "female", measures: { stature: 1000 } },
  heavyMan: { sex: "male", measures: { stature: 1750, mass: 200 } },
  unequalWoman: { sex: "female", percentiles: { stature: 0.3 }, apart: 0.04 },
  "f-average": { sex: "female", massKg: 62, measures: { stature: 1629.4 } },
  "f-small": { sex: "female", massKg: 37.7, measures: { stature: 1481.4, chestCircumference: 778.7, waistCircumference: 599.1, hipCircumference: 829.5 } },
  "m-average": { sex: "male", massKg: 78.4, measures: { stature: 1755.8 } },
  "m-large": { sex: "male", massKg: 118.3, measures: { stature: 1911.2, chestCircumference: 1205.7, waistCircumference: 1029.8, hipCircumference: 1177 } },
  "m-tall": { sex: "male", massKg: 92.6, measures: { stature: 1911.2 } },
  "m-short-legged": { sex: "male", massKg: 78.4, measures: { stature: 1755.8, inseam: 714.7 } },
  "m-long-armed": { sex: "male", massKg: 78.4, measures: { stature: 1755.8, upperArmLength: 364.5 } },
  "m-short-armed": { sex: "male", massKg: 78.4, measures: { stature: 1755.8, upperArmLength: 317.1 } },
  "m-broad": { sex: "male", massKg: 78.4, measures: { stature: 1755.8, biacromialBreadth: 431.5 } },
  "m-narrow": { sex: "male", massKg: 78.4, measures: { stature: 1755.8, biacromialBreadth: 362.3 } },
} as const;
