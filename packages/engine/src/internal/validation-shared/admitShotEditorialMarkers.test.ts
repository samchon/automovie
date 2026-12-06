import type {
  IAutoMovieConstraintViolation,
  IAutoMovieEditorialMarker,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitShotEditorialMarkers } from "./admitShotEditorialMarkers";

test("editorial marker admission owns the source clock and the copied authoring data", (): void => {
  const violations: IAutoMovieConstraintViolation[] = [];
  const marker: IAutoMovieEditorialMarker = {
    id: "beat",
    label: "Dialogue",
    startSeconds: 0,
    endSeconds: 2,
  };
  const authored: IAutoMovieEditorialMarker[] = [marker];
  const admitted: IAutoMovieEditorialMarker[] | undefined =
    admitShotEditorialMarkers(authored, 2, violations);
  assert.deepEqual(admitted, authored, "valid marker");
  assert.equal(
    admitted !== authored && admitted?.[0] !== marker,
    true,
    "the returned list and record are owned copies",
  );
  assert.deepEqual(violations, [], "no findings on admission");

  assert.deepEqual(
    admitShotEditorialMarkers(
      [
        marker,
        { id: "beat", label: " ", startSeconds: 2, endSeconds: 1 },
        { id: "tail", label: "Tail", startSeconds: 1, endSeconds: Infinity },
      ],
      2,
      violations,
    ),
    undefined,
    "no partial result on refusal",
  );
  assert.deepEqual(
    violations.map(({ kind, path }) => [kind, path]),
    [
      ["type", "$input.editorialMarkers[1].label"],
      ["type", "$input.editorialMarkers[1].id"],
      ["range", "$input.editorialMarkers[1].startSeconds"],
      ["range", "$input.editorialMarkers[1].endSeconds"],
      ["range", "$input.editorialMarkers[2].endSeconds"],
    ],
    "precise source fields",
  );
});
