import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeDoor as Door } from "../index";

test("door hardware choices retain the travel of the chosen leaf", (): void => {
  assert.equal(Door.create({ kind: "sliding", latchBackset: "2-3/4in" }, 31).affordance("slide").kind, "slider");
  assert.equal(Door.create({ kind: "hinged", hardware: "knob" }, 31).affordance("hinge").kind, "hinge");
});

test("uses a floor-level clear opening and mirrors the hinge clearance", (): void => {
  for (const [hinge, center] of [["right", -0.022225], ["left", 0.022225]] as const) {
    const aperture = Door.create({
      kind: "hinged",
      hinge,
      nominalWidth: "3ft0in",
      nominalHeight: "6ft8in",
      nominalThickness: "1-3/4in",
    }).affordance("aperture");
    assert.equal(aperture.kind, "aperture");
    assert(aperture.width !== undefined && aperture.height !== undefined);
    assert(Math.abs(aperture.width - 0.86995) < 1e-12);
    assert(Math.abs(aperture.height - 2.032) < 1e-12);
    assert(Math.abs(aperture.frame.translation.x - center) < 1e-12);
    assert.equal(aperture.frame.translation.y, 0);
    assert.equal(aperture.frame.translation.z, 0);
  }
});
