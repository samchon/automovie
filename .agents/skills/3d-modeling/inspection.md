# Inspecting a form

## Measures

- For a form declared in code, write its `IAutoMovieFormExpectation` and make the form pass it before you look at pictures.
- For a form meant to be a closed solid, verify closed-manifold topology before inspecting pictures: zero open boundary edges and one connected component per solid shell.
- For an adopted asset, check a dimension you know.
- Where an action or a view depends on a clearance, measure it between the placed surfaces at the drawn frames. Overlapping bounds do not prove contact, and a collider that does not enclose its surface does not prove clearance.
- To judge whether a form stands, leans or hangs at rest, stage it with a relation for each contact and read the limit `support` of its bodies in the report, which lists it only when it is missed or untested. It counts the weight and the friction of contacts on any plane, and a form without a stated contact is not tested. Report an untested support as unverified.

## Pictures

- Inspect every state the form can take in [correction rounds](../visual-debugging/correction-rounds.md).
- When several landmarks are off together, match the camera before you change the form.

## Export

Open the exported file in the recipient's tool. State what was baked, changed or left out. Deliver no loss that the user has not authorized.
