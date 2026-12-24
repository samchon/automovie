# src/models/architecture/interior/AutoMovieArchetypeMirror.ts#AutoMovieArchetypeMirror.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A wall mirror is a glass in an open frame. A standing one is a glass on a board that hangs by two pins between two posts on their feet, at a maker's sizes or at the author's. Where the author states how far it tilts, the board and its glass turn on a hinge about the pins, and a relation keeps them apart from the posts, the feet and the rail. The face is a contact surface; drawing a reflection is not claimed.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The reflecting face is the frame less two rails, and a standing panel the room between the posts over the feet. Hanging height, feet, panel and mass are required measurements. The posts' width, the pins' height, the tilt and the glass's thickness are the author's, with a named size where they are left out: the panel's thickness, the panel's middle, upright and Bobrick's 1/4 in. The 3 mm between a post and the panel, the pins at a sixth of the panel's thickness and the rail at a quarter of the feet's height are authored in `src/internal/mounted-fixtures/declareStandingMirror.ts`. Rows leave a glass inside the frame and between the posts.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The mirror cases hang the glass's lower edge at 40 inches, exclude all four rails from the face, set a 1/4 in glass flush in an open frame and stand the cheval mirror at its three outside sizes. A standing mirror tilts 20 degrees either way clear of its posts, feet and rail. A mirror that is all frame, all post or all glass, and one pinned over its own top, are reported. The cases have not run since the mirror got its frame and its pins.

- satisfied: false
