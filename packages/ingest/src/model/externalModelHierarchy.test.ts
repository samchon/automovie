import type {
  AutoMovieExternalModelIngestProfile,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalMotionNodeInspection,
} from "@automovie/interface";

import { createExternalModelHierarchyChain } from "../../../../test/src/support/ingest/model-hierarchy/createExternalModelHierarchyChain";
import { createExternalModelHierarchyFixture } from "../../../../test/src/support/ingest/model-hierarchy/createExternalModelHierarchyFixture";
import { inspectExternalModelHierarchyFixture } from "../../../../test/src/support/ingest/model-hierarchy/inspectExternalModelHierarchyFixture";
import { test12ValuesClose } from "../../../../test/src/features/internal/test12ValuesClose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieIngestExternalModel.inspectBytes hierarchy", (): void => {
  test("keeps static transform admission separate from motion restrictions", (): void => {
    for (const transform of [
      {
        node: { matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 4, 5, 6, 1] },
        message: "nodes[0].matrix is unsupported",
      },
      {
        node: { scale: [0, 1, 1] },
        message: "nodes[0].scale must contain only positive values.",
      },
      {
        node: { scale: [-1, 1, 1] },
        message: "nodes[0].scale must contain only positive values.",
      },
    ]) {
      const fixture: ReturnType<typeof createExternalModelHierarchyFixture> =
        createExternalModelHierarchyFixture();
      Object.assign(fixture.document.nodes[0]!, transform.node);
      fixture.document.animations[0]!.channels[0]!.target.node = 1;
      assert.ok(
        test12ValuesClose(
          inspectExternalModelHierarchyFixture(fixture, "gltf-static-v1").profile,
          "gltf-static-v1",
        ),
        "static hierarchy accepts the declared transform",
      );
      assert.ok(
        throwsError(
          (): IAutoMovieExternalModelInspection =>
            inspectExternalModelHierarchyFixture(fixture, "gltf-motion-v1"),
          transform.message,
        ),
        "motion retains its explicit transform restriction",
      );
    }

    const single: ReturnType<typeof createExternalModelHierarchyChain> =
      createExternalModelHierarchyChain(1);
    assert.ok(
      test12ValuesClose(
        inspectExternalModelHierarchyFixture(single, "gltf-static-v1").counts
          .nodes,
        1,
      ),
      "single root",
    );
    single.document.nodes[0]!.children = [0];
    assert.ok(
      throwsError(
        (): IAutoMovieExternalModelInspection =>
          inspectExternalModelHierarchyFixture(single, "gltf-static-v1"),
        "nodes[0] belongs to a parent cycle.",
      ),
      "single node self-cycle",
    );
    single.document.nodes = [];
    single.document.scenes = [{}];
    single.document.animations = [];
    assert.ok(
      test12ValuesClose(
        inspectExternalModelHierarchyFixture(single, "gltf-static-v1").counts
          .nodes,
        0,
      ),
      "empty node forest in a mesh library",
    );
  });

  test("admits a deep static forest and refuses a cycle without a selected scene", (): void => {
    const fixture: ReturnType<typeof createExternalModelHierarchyChain> =
      createExternalModelHierarchyChain(16_384);
    assert.ok(
      test12ValuesClose(
        inspectExternalModelHierarchyFixture(fixture, "gltf-static-v1").counts
          .nodes,
        16_384,
      ),
      "deep static hierarchy inventory",
    );
    fixture.document.nodes[0]!.children = [16_383];
    fixture.document.scenes = undefined;
    assert.ok(
      throwsError(
        (): IAutoMovieExternalModelInspection =>
          inspectExternalModelHierarchyFixture(fixture, "gltf-static-v1"),
        "nodes[0] belongs to a parent cycle.",
      ),
      "deep static cycle retains its cause",
    );
  });

  test("admits a shallow motion forest and refuses a deep cycle", (): void => {
    const accepted: IAutoMovieExternalModelInspection =
      inspectExternalModelHierarchyFixture(
        createExternalModelHierarchyChain(2),
        "gltf-motion-v1",
      );
    assert.ok(
      test12ValuesClose(
        {
          nodes: accepted.motion?.nodes.length,
          parent: accepted.motion?.nodes[0]?.parent,
          root: accepted.motion?.nodes[1]?.parent,
        },
        { nodes: 2, parent: "node_1", root: null },
      ),
      "adjacent acyclic forest is admitted",
    );
    const fixture: ReturnType<typeof createExternalModelHierarchyChain> =
      createExternalModelHierarchyChain(16_384);

    fixture.document.nodes[0]!.children = [16_383];
    fixture.document.scenes = undefined;
    assert.ok(
      throwsError(
        (): IAutoMovieExternalModelInspection =>
          inspectExternalModelHierarchyFixture(fixture, "gltf-motion-v1"),
        "nodes[0] belongs to a parent cycle.",
      ),
      "deep motion cycle retains its cause",
    );
  });

  test("checks parent and child references across every profile", (): void => {
    const profiles: AutoMovieExternalModelIngestProfile[] = [
      "gltf-static-v1",
      "gltf-humanoid-v1",
      "gltf-motion-v1",
      "vrm-humanoid-v1",
    ];
    for (const profile of profiles) {
      const fixture: ReturnType<typeof createExternalModelHierarchyFixture> =
        createExternalModelHierarchyFixture();
      const baseline: IAutoMovieExternalModelInspection =
        inspectExternalModelHierarchyFixture(fixture, profile);
      assert.ok(
        test12ValuesClose(baseline.profile, profile),
        `${profile}: baseline profile`,
      );
      assert.ok(
        test12ValuesClose(baseline.counts.nodes, 2),
        `${profile}: distinct roots`,
      );
      if (profile === "gltf-humanoid-v1" || profile === "vrm-humanoid-v1")
        assert.ok(
          test12ValuesClose(baseline.humanoidBones, [
            { bone: "hips", node: 1, weighted: true },
          ]),
          `${profile}: weighted hips`,
        );
      if (profile === "gltf-motion-v1")
        assert.ok(
          test12ValuesClose(baseline.motion?.nodeIds, ["node_0", "node_1"]),
          `${profile}: animated node`,
        );

      fixture.document.nodes[1]!.children = [0];
      fixture.document.scenes = [{ nodes: [1] }];
      const parented: IAutoMovieExternalModelInspection =
        inspectExternalModelHierarchyFixture(fixture, profile);
      assert.ok(
        test12ValuesClose(parented.counts.nodes, 2),
        `${profile}: child zero is valid`,
      );
      if (profile === "gltf-motion-v1")
        assert.ok(
          test12ValuesClose(
            parented.motion?.nodes.map(
              (node: IAutoMovieExternalMotionNodeInspection): string | null =>
                node.parent,
            ),
            ["node_1", null],
          ),
          `${profile}: validated parent map reaches normalization`,
        );

      for (const invalid of [
        {
          children: [[0], undefined],
          message: "nodes[0] belongs to a parent cycle.",
        },
        { children: [[1], [0]], message: "nodes[0] belongs to a parent cycle." },
        {
          children: [[1, 1], undefined],
          message: "nodes[0].children repeats node 1.",
        },
        {
          children: [[2], [2], undefined],
          message: "nodes[2] has multiple parents 0 and 1.",
        },
      ]) {
        const candidate: ReturnType<typeof createExternalModelHierarchyFixture> =
          createExternalModelHierarchyFixture();
        candidate.document.nodes = invalid.children.map(
          (
            children: number[] | undefined,
            index: number,
          ): {
            children: number[] | undefined;
            name?: string;
            mesh?: number;
            skin?: number;
            matrix?: number[];
            scale?: number[];
          } => ({
            ...candidate.document.nodes[index],
            children,
          }),
        );
        candidate.document.scenes = undefined;

        assert.ok(
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectExternalModelHierarchyFixture(candidate, profile),
            invalid.message,
          ),
          `${profile}: ${invalid.message}`,
        );
      }

      for (const index of [2, -1, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
        const candidate: ReturnType<typeof createExternalModelHierarchyFixture> =
          createExternalModelHierarchyFixture();
        candidate.document.nodes[0]!.children = [index];
        assert.ok(
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectExternalModelHierarchyFixture(candidate, profile),
            "nodes[0].children[0] does not resolve inside its declared inventory.",
          ),
          `${profile}: invalid child index ${index}`,
        );
      }
    }
  });

  test("checks scene roots across every profile without forbidding shared roots", (): void => {
    const profiles: AutoMovieExternalModelIngestProfile[] = [
      "gltf-static-v1",
      "gltf-humanoid-v1",
      "gltf-motion-v1",
      "vrm-humanoid-v1",
    ];
    for (const profile of profiles) {
      const fixture: ReturnType<typeof createExternalModelHierarchyFixture> =
        createExternalModelHierarchyFixture();
      fixture.document.nodes.push({ mesh: 0, name: "Instance" });
      fixture.document.scenes = [{ nodes: [0, 1, 2] }, { nodes: [0, 2] }];
      for (const scene of [undefined, 0, 1]) {
        fixture.document.scene = scene;
        const accepted: IAutoMovieExternalModelInspection =
          inspectExternalModelHierarchyFixture(fixture, profile);
        assert.ok(
          test12ValuesClose(accepted.counts, {
            nodes: 3,
            meshes: 1,
            skins: 1,
            animations: 1,
          }),
          `${profile}: mesh instances remain distinct`,
        );
      }

      fixture.document.scene = 0;
      fixture.document.scenes[1] = { nodes: [0, 0] };
      assert.ok(
        throwsError(
          (): IAutoMovieExternalModelInspection =>
            inspectExternalModelHierarchyFixture(fixture, profile),
          "scenes[1].nodes[1] repeats root node 0.",
        ),
        `${profile}: repeated root in unselected scene`,
      );
      fixture.document.scenes = [{ nodes: [0, 1, 2] }];
      fixture.document.nodes[0]!.children = [1];
      assert.ok(
        throwsError(
          (): IAutoMovieExternalModelInspection =>
            inspectExternalModelHierarchyFixture(fixture, profile),
          "scenes[0].nodes[1] references non-root node 1.",
        ),
        `${profile}: a parented node is not a scene root`,
      );
      fixture.document.scenes = [{ nodes: [0, 2] }];
      assert.ok(
        test12ValuesClose(
          inspectExternalModelHierarchyFixture(fixture, profile).profile,
          profile,
        ),
        `${profile}: root-only scene repairs the declaration`,
      );
      fixture.document.scenes = [{ nodes: [3] }];
      assert.ok(
        throwsError(
          (): IAutoMovieExternalModelInspection =>
            inspectExternalModelHierarchyFixture(fixture, profile),
          "scenes[0].nodes[0] does not resolve inside its declared inventory.",
        ),
        `${profile}: scene root index must resolve`,
      );

      fixture.document.scenes = [{}];
      for (const scene of [1, -1, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
        fixture.document.scene = scene;
        assert.ok(
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectExternalModelHierarchyFixture(fixture, profile),
            "scene does not resolve inside its declared inventory.",
          ),
          `${profile}: invalid default scene ${scene}`,
        );
      }
      fixture.document.scene = 0;
      assert.ok(
        test12ValuesClose(
          inspectExternalModelHierarchyFixture(fixture, profile).profile,
          profile,
        ),
        `${profile}: scene with no roots`,
      );
      for (const scenes of [undefined, []]) {
        fixture.document.scenes = scenes;
        assert.ok(
          throwsError(
            (): IAutoMovieExternalModelInspection =>
              inspectExternalModelHierarchyFixture(fixture, profile),
            "scene does not resolve inside its declared inventory.",
          ),
          `${profile}: selected scene requires an inventory`,
        );
        fixture.document.scene = undefined;
        assert.ok(
          test12ValuesClose(
            inspectExternalModelHierarchyFixture(fixture, profile).profile,
            profile,
          ),
          `${profile}: unselected scene library`,
        );
        fixture.document.scene = 0;
      }
    }
  });
});
