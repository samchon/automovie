import { test } from "../../../../test/src/support/unit";
import { checks } from "./test_engine_geometry_mesh_boundary_cycles.test";

for (const [name, verify] of checks) test(name, verify);
