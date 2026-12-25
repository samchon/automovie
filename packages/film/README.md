# `@automovie/film`

What the audience sees and hears across an edit: frame clocks, edit layout, camera placement and optics, visibility, lighting changes, sound and delivery plans. `@automovie/render` draws the result. A production reaches these queries through the film service of `@automovie/compiler`.

## Upgrade

These changes ask for an edit in code that was written against an earlier version:

- The answer on the reach of a limb has no field `reachable`. Each limb has its own answer, named after its end, such as `leftHandReach`, with `"reached"`, `"impossible"` or `"not-found"`. The last one means that the search found no pose, not that none exists.
- A pose hint names its joint by `joint`, the path in its rig, for every body. There is no `bone`.
- A delivery subject of a garment or of a model at rest has `type: "meshes"`, with a list of meshes, frames and images.
- The types `IAutoMovieComputeModelRestExtent` and `IAutoMovieComputeModelRestExtentResultValue` are gone. No public function took or returned them.
- A shot names every place that it follows by one `IAutoMovieFrameReference`, the same terms as a staging. The target of a camera or a focus is `{ type: "frame", frame }`, a region lists `frames` of one body or several and has no `performer` or `joints`, and a spatial selector of the kind `feature` takes such a frame in place of a request with an `offset`. The selectors `formation` and `landmark` are gone, since no event could ever measure them.
- A condition of an event or a state names any coordinate of any body as `{ kind: "coordinate", body, of, axis? }`, with its value in the unit that the rig states. The kind `joint-angle` with `actor` and `bone` is gone.
- The sound of a film is read from its staging alone. `lowerFilmSoundEvents` and `prepareFilmSoundEvents` are gone. `masterProductionSound` returns a result with its findings and no longer throws.
- The queries `film.push` and `film.check` are gone, and no clearance answers `uncertain`. The camera meets bodies and still things in one sweep.

These changes add cases that a reader must handle:

- The `picture` of a production frame may be a `"stack"`, a list of plays with their weights, where blends overlap or a layer has a clip. A play there may have a `window`: the part of the film in which it lies, the part of its own picture that fills it, and an outline. It covers what is under it only inside the window.
- The `entries` of a scheduled frame may hold more than two ids. `weights` then gives the weight of each.
- The `kind` of a loss in an export timeline may be `"layer"`.
- A clearance check of a camera on a path follows the easing of its keys. A move that passed before may now be a violation.

## Compare the shots of a cut

`cuts` of a prepared production tells for each hard cut between two plays of one scene how both cameras see the subjects that both shots declare by the same id: on which side of the line of two subjects the camera stands, which one is farther left in the picture, by how much a subject changes its size, and how far the camera turns about it. Two different sides mean that the cut crosses the line. Little change of size and turn makes a cut look like a jump. These are facts, and a subject that a camera does not see whole is named.

`cut` of a play in the sequence states what the cut into it does:

```ts
cut: [
  { type: "side", between: ["rider", "cart"], changes: true },
  { type: "size", of: "rider", minimum: 0.5 },
]
```

- `side` and `order` say of two subjects whether the cut changes them. A change without a statement is a warning, so a crossing of the line that is meant is stated.
- `size` in doublings and `turn` in radians bound the change of one subject. Without a statement they are not compared, because no general bound is known.
- A statement that does not hold, or whose subject cannot be measured, is a finding of the edit. The film plays as it is.
