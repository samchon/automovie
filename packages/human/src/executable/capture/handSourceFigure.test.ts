import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../M_AVERAGE_PARAMETERS";
import { handSourceFigure } from "./handSourceFigure";

test.each([
  ["m-average", M_AVERAGE_PARAMETERS],
  ["f-average", F_AVERAGE_PARAMETERS],
])("%s keeps each unjoined little finger and its sections in the same frame", (person, parameters) => {
  const figure = handSourceFigure(person, parameters);
  try {
    assert.equal(figure.object.children.length, 12);
    for (const side of ["left", "right"]) {
      const part = `finger.${side}.little`;
      const finger = figure.object.getObjectByName(part);
      assert.ok(finger instanceof THREE.Mesh);
      const box = new THREE.Box3().setFromBufferAttribute(finger.geometry.getAttribute("position"));
      const section = figure.marks.find((mark) => mark.path.includes(part));
      assert.ok(section?.shape.type === "polyline", JSON.stringify(figure.marks[0]?.path));
      const points = section.shape.points;
      const center = new THREE.Vector3();
      for (let i = 0; i < points.length; i += 3)
        center.add(new THREE.Vector3().fromArray(points, i));
      center.multiplyScalar(3 / points.length);
      assert.ok(box.containsPoint(center), JSON.stringify({ box, center }));
    }
  } finally {
    figure.dispose();
  }
});
