import { test } from "../../../../test/src/support/unit";
import { checks } from "./test_engine_geometry_solid_split.test";

for (const [name, verify] of checks) test(name, verify);
