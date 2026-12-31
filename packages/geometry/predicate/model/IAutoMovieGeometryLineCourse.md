# src/model/IAutoMovieGeometryLineCourse.ts#IAutoMovieGeometryLineCourse.IContact.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`at` gives the point of the centreline at a share, from 0 to 1, of the length that a line lies on one round body. `src/internal/model-lines/touchRound.ts` and `src/internal/model-lines/extendContact.ts` state it for one arc, and `src/internal/model-lines/joinContacts.ts` for arcs that follow each other without a corner. The body is a ball or a cylinder with a radius, and no rule names a model or a caller.

`packages/kinematics/src/internal/rig-making/modelCords.ts` divides a cord by its bending and asks for each inner point of a contact. Kinematics chooses the number of points, and Physics moves the cord.

`packages/kinematics/src/internal/rig-making/modelCords.test.ts#lowers round and flat guided lines with begin, rest, guides, drive, pre-tension and admission` expects a point of the cord on the surface of its guide. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One question gives one point. No direction, drawn line, section or mass is calculated for it.
- Shape construction: Reviewed and applied. The point is the centre, the radius along the turned normal and an even climb along the axis of a cylinder. No face or chord is made.
- Spatial queries: Reviewed and inapplicable. The contact already belongs to its body. A joined contact finds its arc by walking the tight arc and at most one arc of slack at each end.
- Coupling: Reviewed and inapplicable. The place and the turn of the arc are settled before the contact is returned, and no question solves for them again.
- Numerical decisions: Reviewed and applied. On a joined contact the length before the share decides the arc. Where rounding picks the neighbour, both arcs give the same place up to rounding. The share 1 gives the end of the last arc exactly as that arc states it.
- Approximation: Reviewed and applied. The arc is evaluated in closed form, so only the rounding of the sine, the cosine and the sums is left. `from` and `to` keep a held point as given, and `at(0)` and `at(1)` can differ from them by that rounding. How far the course itself lies from the exact one is judged with `AutoMovieGeometryModel.layLine`.

`src/internal/model-lines/layLine.test.ts#climbs along a cylinder evenly with its length` and `#runs over a cylinder and a sphere on the stated side` read the arcs through the drawing, not through the public contact.

Cases still due: points at several shares of a public contact compared with an independent circle and helix, a contact joined from two arcs on both sides of their border, and an arc that is read from its other end.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The centre, the frame, the first angle, the turn and the pitch are found once when the arc is laid. Each question then takes the same few steps, so K points of a contact take K evaluations and no arc is laid again. Kinematics asks for each share once, so points are not kept.

The drawing in `src/internal/model-lines/layLine.ts` and the public contact read the same functions of the arc, so there is no second formula. A contact belongs to one course and reads nothing that can change after it.

Cases still due: the evaluations for K and 2K points with no arc laid again, and the points of a line that is changed and changed back, compared with a fresh course.

- satisfied: true

# src/model/IAutoMovieGeometryLineCourse.ts#IAutoMovieGeometryLineCourse.IContact.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`tangent` gives the unit direction of the line at a share, from 0 to 1, of the length of a contact, pointing from the first hold to the last. It is stated beside `at` in the same three files, for any ball or cylinder.

`packages/kinematics/src/internal/rig-making/modelCords.ts` asks for it at 0 or 1 where a cord begins or ends on a body, and lays the free end beyond the hold along it.

`packages/kinematics/src/internal/rig-making/modelCords.test.ts#handles multi-guide, sphere guide, overhangs and untouched guides cleanly` lays a free end after a straight stretch. No case lays one directly after a contact. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One question gives one direction, and no point is calculated for it.
- Shape construction: Reviewed and applied. The direction is the derivative of the arc by its share, made one unit long. No points beside it are taken for a difference.
- Spatial queries: Reviewed and inapplicable. The arc is found as in `at`.
- Coupling: Reviewed and inapplicable. Turn and climb are settled with the arc.
- Numerical decisions: Reviewed and applied. A contact without length is left out of the course, so the derivative of a stated contact is never zero. An arc that is read from its other end has its direction reversed.
- Approximation: Reviewed and applied. The direction is exact for the arc up to rounding. Arcs are joined only where their unit directions differ by at most `1e-9`, so the direction jumps by no more than that inside a contact. The interface states that a greater angle separates two contacts.

`src/internal/model-lines/layLine.test.ts#orients a held end on a round guide along its contact tangent in both directions`, `#follows the contact tangent at two held ends including a climbing half turn` and `#keeps tangents at both ends when the support is tilted and translated` compare the ends with directions worked out by hand at `1e-12`. They read the arcs through the drawing, not through the public contact.

Cases still due: directions at inner shares of a public contact compared with an independent circle and helix, both sides of the border in a joined contact, and an arc that is read from its other end.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It reads the frame, the turn and the pitch that were found when the arc was laid. Kinematics needs one direction for each end of a cord, so nothing is kept. The joining of arcs, the bound of their corner and the drawing read the same function.

Cases still due: the directions of a line that is changed and changed back, compared with a fresh course.

- satisfied: true
