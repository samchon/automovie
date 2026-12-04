import { test } from "../../../../test/src/support/unit";
import { checks } from "./test_architecture_design_lineage_buildup.test";

for (const [name, verify] of checks) test(name, verify);
