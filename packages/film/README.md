# `@automovie/film`

What the audience sees and hears across an edit: frame clocks, edit layout, camera placement and optics, visibility, lighting changes, sound and delivery plans. `@automovie/render` draws the result. A production reaches these queries through the film service of `@automovie/compiler`.

## Upgrade

These changes ask for an edit in code that was written against an earlier version:

- The answer on the reach of a limb has no field `reachable`. Each limb has its own answer, named after its end, such as `leftHandReach`, with `"reached"`, `"impossible"` or `"not-found"`. The last one means that the search found no pose, not that none exists.
- A pose hint names its joint by `joint`, the path in the skeleton. `bone` is present only for the joints of a person.
- A delivery subject of a garment or of a model at rest has `type: "meshes"`, with a list of meshes, frames and images.
- The types `IAutoMovieComputeModelRestExtent` and `IAutoMovieComputeModelRestExtentResultValue` are gone. No public function took or returned them.
- A shot names every place that it follows by one `IAutoMovieFrameReference`, the same terms as a staging. The target of a camera or a focus is `{ type: "frame", frame }`, a region lists `frames` of one body or several and has no `performer` or `joints`, and a spatial selector of the kind `feature` takes such a frame in place of a request with an `offset`. The selectors `formation` and `landmark` are gone, since no event could ever measure them.

These changes add cases that a reader must handle:

- The `picture` of a production frame may be a `"stack"`, a list of plays with their weights, where blends overlap or a layer has a clip.
- The `entries` of a scheduled frame may hold more than two ids. `weights` then gives the weight of each.
- The `kind` of a loss in an export timeline may be `"layer"`.
- A clearance check of a camera on a path follows the easing of its keys. A move that passed before may now be a violation, or undecided where a curved path leaves less than twice its `deviation` to spare.
