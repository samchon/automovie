import { test } from "node:test";

import { test_motions_authoring_cut } from "./test_motions_authoring_cut.test";

test("admits adjacent cut windows and reports invalid or overlapping rows", test_motions_authoring_cut);
