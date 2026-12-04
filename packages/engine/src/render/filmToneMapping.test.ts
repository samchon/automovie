import { test } from "../../../../test/src/support/unit";
import { checks } from "./test_engine_film_respond_film_color_tone_curves.test";

for (const [name, verify] of checks) test(name, verify);
