import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";

describe("AutoMovieArchetypeSpectacles", (): void => {
  test("names every missing authored measure at once", (): void => {
    for (const field of ["width", "thickness", "mass"] as const) {
      const built = compiler.model.compile(
        AutoMovieArchetypeSpectacles.create(
          { ...AutoMovieArchetypeSpectacles.REFERENCE, [field]: undefined },
          1,
        ),
      );
      const faults = requireDrawnFaults(built, field);
      assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
    }
  });

  test("applies authored opacities, templeHold and templeCut", (): void => {
    const plain = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSpectacles.create(AutoMovieArchetypeSpectacles.REFERENCE, 1),
      ),
    );
    const own = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSpectacles.create(
          {
            ...AutoMovieArchetypeSpectacles.REFERENCE,
            opacities: { lens: 0.5, pads: 0.25 },
            templeHold: 0.04,
            templeCut: 0.0009,
          },
          1,
        ),
      ),
    );
    const opacityOf = (publication: typeof plain, partName: string): number => {
      const [id] = publishedParts({ compiler, publication }, partName);
      const part = publication.model.parts.find((one) => one.id === id)!;
      return publication.model.materials.find((mat) => mat.id === part.material)!.opacity;
    };
    const volumeOf = (publication: typeof plain, partName: string): number =>
      publishedParts({ compiler, publication }, partName).reduce(
        (sum, id) => sum + publication.model.cells.get(id)!.volume,
        0,
      );
    assert.equal(opacityOf(plain, "lensLeft"), AutoMovieArchetypeSpectacles.OPACITIES.eyeglasses.lens);
    assert.equal(opacityOf(plain, "leftNosePad"), AutoMovieArchetypeSpectacles.OPACITIES.eyeglasses.pads);
    assert.equal(opacityOf(own, "lensLeft"), 0.5);
    assert.equal(opacityOf(own, "lensRight"), 0.5);
    assert.equal(opacityOf(own, "leftNosePad"), 0.25);
    assert.equal(opacityOf(own, "rightNosePad"), 0.25);

    for (const id of ["leftTempleGrip", "rightTempleGrip"] as const) {
      const grip = own.model.affordances.find((site) => site.id === id)!;
      assert.ok(Math.abs(grip.frame.translation.z + 0.04) < 1e-9, `${id}: ${grip.frame.translation.z}`);
    }
    assert.equal(own.model.dimensions.templeCut, 0.0009);
    assert.ok(volumeOf(own, "leftTemple") < volumeOf(plain, "leftTemple"));

    const pastBend = compiler.model.compile(
      AutoMovieArchetypeSpectacles.create(
        { ...AutoMovieArchetypeSpectacles.REFERENCE, templeHold: 0.12 },
        1,
      ),
    );
    const faults = requireDrawnFaults(pastBend, "templeHold past bend");
    assert.ok(
      faults.some(({ reason }) => reason.includes("A hand takes the temple before its bend.")),
      JSON.stringify(faults),
    );
  });
});
