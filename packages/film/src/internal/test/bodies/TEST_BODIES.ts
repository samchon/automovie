import type { ITestBody } from "./ITestBody";
import { TEST_HORSE } from "./TEST_HORSE";
import { TEST_MACHINE } from "./TEST_MACHINE";
import { TEST_PERSON } from "./TEST_PERSON";

/** The bodies a test of a body goes through: they have no limb in common. */
export const TEST_BODIES: readonly ITestBody[] = [TEST_PERSON, TEST_HORSE, TEST_MACHINE];
