import { PEOPLE } from "@automovie/config";

import { createHumanPerson } from "../../measure-estimate/createHumanPerson";
import type { IHumanTestPerson } from "./IHumanTestPerson";

const person = (name: keyof typeof PEOPLE): IHumanTestPerson => {
  const { massKg, parameters } = createHumanPerson(PEOPLE[name]);
  return { mass: massKg, params: parameters };
};

/**
 * The nine people on whom a law of the body is tested. A law that holds for the average person
 * only fails on one of the others.
 */
export const HUMAN_TEST_PEOPLE = {
  averageWoman: person("averageWoman"),
  averageMan: person("averageMan"),
  smallWoman: person("smallWoman"),
  largeWoman: person("largeWoman"),
  smallMan: person("smallMan"),
  largeMan: person("largeMan"),
  child: person("child"),
  heavyMan: person("heavyMan"),
  unequalWoman: person("unequalWoman"),
} as const satisfies Readonly<Record<string, IHumanTestPerson>>;
