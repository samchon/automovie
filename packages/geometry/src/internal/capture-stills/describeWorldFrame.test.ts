import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryCaptureRecord } from "../../render/AutoMovieGeometryCaptureRecord";

test("writes a world frame as the text that stored records hash", (): void => {
  assert.equal(
    AutoMovieGeometryCaptureRecord.describeWorldFrame("harbor"),
    '{"id":"harbor","up":"y","metersPerUnit":1}',
  );
  assert.equal(
    AutoMovieGeometryCaptureRecord.describeWorldFrame('the "old" quay'),
    '{"id":"the \\"old\\" quay","up":"y","metersPerUnit":1}',
  );
});
