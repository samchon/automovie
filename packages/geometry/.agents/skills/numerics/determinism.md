# Reproducible draws

Key each declared draw by its seed, stream and ordered stable identifiers, outermost owner first. Include the repetition index when the contract requests an independent draw per repeat. Keep evaluation order and the number of previous reads out of the key.

Check that reordering independent declarations, skipping an unused output and requesting a subset leave each retained draw unchanged.
